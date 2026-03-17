import { z } from 'zod';

export const ReplySchema = z.object({
  text: z.string().min(1).max(2000),
});

export type ReplyInput = z.infer<typeof ReplySchema>;
