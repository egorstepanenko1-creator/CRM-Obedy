import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { AuthCodePurpose, UserRole } from '@prisma/client';
import { prisma } from '../../prisma/client';
import { env } from '../../config/env';
import { normalizePhone } from '../../utils/phone';
import { RequestCodeInput, VerifyCodeInput } from './auth.dto';
import { logInfo } from '../../config/logger';

const AUTH_CODE_TTL_MINUTES = 10;
const JWT_TTL_DAYS = 7;

type RequestMeta = {
  ip?: string;
  userAgent?: string;
};

type UserSafe = {
  id: string;
  role: UserRole;
};

const hashCode = (code: string): string => {
  const hmac = crypto.createHmac('sha256', env.AUTH_PEPPER);
  hmac.update(code);
  return hmac.digest('hex');
};

export const generateAuthCode = (): string => {
  const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
  return code;
};

const maskCode = (code: string): string => {
  return code.replace(/\d(?=\d{2})/g, '*');
};

export const requestLoginCode = async (
  input: RequestCodeInput,
  meta: RequestMeta,
): Promise<{ ok: true }> => {
  const phone = normalizePhone(input.phone);

  const user = await prisma.user.upsert({
    where: { phone },
    update: {},
    create: {
      phone,
    },
  });

  const code = generateAuthCode();
  const codeHash = hashCode(code);
  const expiresAt = new Date(Date.now() + AUTH_CODE_TTL_MINUTES * 60 * 1000);

  await prisma.authCode.create({
    data: {
      userId: user.id,
      purpose: AuthCodePurpose.LOGIN,
      codeHash,
      expiresAt,
      ip: meta.ip,
      userAgent: meta.userAgent,
    },
  });

  if (env.NODE_ENV === 'development') {
    logInfo('Login code generated (masked)', {
      phone,
      code: maskCode(code),
    });
  }

  // Do not reveal whether user exists or not – always same response shape
  return { ok: true };
};

export const verifyLoginCode = async (
  input: VerifyCodeInput,
  meta: RequestMeta,
): Promise<{ token: string; user: UserSafe }> => {
  const phone = normalizePhone(input.phone);

  const user = await prisma.user.findUnique({
    where: { phone },
  });

  // To avoid user enumeration, respond with generic error on failure
  if (!user) {
    throw new Error('Invalid code or phone');
  }

  const authCode = await prisma.authCode.findFirst({
    where: {
      userId: user.id,
      purpose: AuthCodePurpose.LOGIN,
      usedAt: null,
      expiresAt: {
        gt: new Date(),
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  if (!authCode) {
    throw new Error('Invalid code or phone');
  }

  const providedHash = hashCode(input.code);
  const storedHash = authCode.codeHash;

  const providedBuffer = Buffer.from(providedHash, 'hex');
  const storedBuffer = Buffer.from(storedHash, 'hex');

  if (
    providedBuffer.length !== storedBuffer.length ||
    !crypto.timingSafeEqual(providedBuffer, storedBuffer)
  ) {
    // Optional: could track failed attempts per IP/phone here
    throw new Error('Invalid code or phone');
  }

  await prisma.authCode.update({
    where: { id: authCode.id },
    data: {
      usedAt: new Date(),
      ip: meta.ip ?? authCode.ip,
      userAgent: meta.userAgent ?? authCode.userAgent,
    },
  });

  const payload = {
    sub: user.id,
    role: user.role,
  };

  const token = jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: `${JWT_TTL_DAYS}d`,
  });

  const safeUser: UserSafe = {
    id: user.id,
    role: user.role,
  };

  return { token, user: safeUser };
};

/** Dev only: return token for first ADMIN user (e.g. phone "0" bypass). */
export const devBypassAdmin = async (): Promise<{ token: string; user: UserSafe }> => {
  if (env.NODE_ENV !== 'development') {
    throw new Error('Not available');
  }
  const admin = await prisma.user.findFirst({
    where: { role: UserRole.ADMIN },
  });
  if (!admin) {
    throw new Error('No admin user in database (run seed)');
  }
  const payload = { sub: admin.id, role: admin.role };
  const token = jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: `${JWT_TTL_DAYS}d`,
  });
  return {
    token,
    user: { id: admin.id, role: admin.role },
  };
};

