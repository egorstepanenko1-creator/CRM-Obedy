import { type ZodTypeAny, ZodError } from 'zod';
import { NextFunction, Request, Response } from 'express';

type Location = 'body' | 'query' | 'params';

export const validate =
  (schema: ZodTypeAny, location: Location = 'body') =>
  (req: Request, res: Response, next: NextFunction): void => {
    const data = req[location];

    try {
      const parsed = schema.parse(data);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (req as any)[location] = parsed;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        res.status(400).json({
          ok: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request data',
            details: err.flatten(),
          },
        });
        return;
      }

      next(err);
    }
  };

