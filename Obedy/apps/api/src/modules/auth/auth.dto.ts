import { z } from 'zod';

export const RequestCodeSchema = z.object({
  phone: z.string().min(5),
});

export const VerifyCodeSchema = z.object({
  phone: z.string().min(5),
  code: z
    .string()
    .regex(/^\d{6}$/, 'Code must be 6 digits'),
});

export type RequestCodeInput = z.infer<typeof RequestCodeSchema>;
export type VerifyCodeInput = z.infer<typeof VerifyCodeSchema>;

