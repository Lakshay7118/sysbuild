import { z } from 'zod';

export const createDemoScheduleSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  companyName: z.string().optional().nullable(),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional().nullable(),
  scheduledDate: z.string().min(1, 'Scheduled date is required'), // e.g. "2026-07-28"
  scheduledTime: z.string().min(1, 'Scheduled time is required'), // e.g. "11:30 AM"
  timezone: z.string().optional().default('Sydney NSW (AEST)'),
});

export const demoSchedulePaginationSchema = z.object({
  page: z.coerce.number().optional().default(1),
  limit: z.coerce.number().optional().default(20),
  search: z.string().optional(),
  status: z.string().optional(),
  sortBy: z.string().optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

export type CreateDemoScheduleInput = z.infer<typeof createDemoScheduleSchema>;
export type DemoSchedulePaginationQuery = z.infer<typeof demoSchedulePaginationSchema>;
