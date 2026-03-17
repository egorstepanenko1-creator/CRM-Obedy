import { z } from 'zod';
import path from 'path';
import fs from 'fs';

const packageJsonPath = path.resolve(__dirname, '..', '..', 'package.json');
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8')) as {
  version?: string;
};

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z
    .string()
    .transform((v) => parseInt(v, 10))
    .refine((v) => !Number.isNaN(v), 'PORT must be a number')
    .default('4000' as unknown as string),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(16),
  INTEGRATION_TOKEN: z.string().min(8),
  AUTH_PEPPER: z.string().min(16),
  WEB_ORIGIN: z.string().optional(),
  APP_VERSION: z.string().optional(),
  SEED_ADMIN_PHONE: z.string().optional(),
  OPENAI_API_KEY: z.string().min(1).optional(),
});

const rawEnv = {
  NODE_ENV: process.env.NODE_ENV,
  PORT: process.env.PORT ?? '4000',
  DATABASE_URL: process.env.DATABASE_URL,
  JWT_SECRET: process.env.JWT_SECRET,
  INTEGRATION_TOKEN: process.env.INTEGRATION_TOKEN,
  AUTH_PEPPER: process.env.AUTH_PEPPER,
  WEB_ORIGIN: process.env.WEB_ORIGIN,
  APP_VERSION: process.env.APP_VERSION ?? packageJson.version ?? '0.0.0',
  SEED_ADMIN_PHONE: process.env.SEED_ADMIN_PHONE,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
};

const parsed = EnvSchema.safeParse(rawEnv);

if (!parsed.success) {
  // eslint-disable-next-line no-console
  console.error('Invalid environment configuration:', parsed.error.format());
  // Fail fast on invalid env
  process.exit(1);
}

export const env = parsed.data;

