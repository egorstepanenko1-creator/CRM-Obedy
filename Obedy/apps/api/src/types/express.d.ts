import type { UserRole } from '@prisma/client';

declare global {
  namespace Express {
    // Extend Express Request with auth and tracing info
    interface UserPayload {
      id: string;
      role: UserRole;
    }

    interface Request {
      user?: UserPayload;
      requestId?: string;
    }
  }
}

export {};

