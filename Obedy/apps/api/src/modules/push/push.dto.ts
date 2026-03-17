import { z } from 'zod';

export const RegisterDeviceSchema = z.object({
  phone: z.string().min(10),
  platform: z.enum(['IOS', 'ANDROID', 'WEB']),
  token: z.string().min(1),
});
export type RegisterDeviceBody = z.infer<typeof RegisterDeviceSchema>;
