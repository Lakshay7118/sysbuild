import { z } from 'zod';

export const createNotificationSchema = z.object({
  userId: z.string().uuid(),
  title: z.string().min(1),
  message: z.string().min(1),
  channel: z.string().optional(),
  type: z.string().optional(),
  link: z.string().url().optional(),
  metadata: z.record(z.any()).optional(),
});
