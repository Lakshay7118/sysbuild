import { z } from 'zod';

export const createScheduleTaskSchema = z.object({
  projectId: z.string().uuid(),
  title: z.string().min(1),
  description: z.string().optional(),
  startDate: z.string().datetime().or(z.date()),
  endDate: z.string().datetime().or(z.date()),
  status: z.enum(['TODO', 'IN_PROGRESS', 'DONE', 'BLOCKED']).optional(),
  dependencies: z.array(z.string().uuid()).optional(),
  color: z.string().optional(),
});

export const updateScheduleTaskSchema = createScheduleTaskSchema.partial();
