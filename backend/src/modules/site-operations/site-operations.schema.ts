import { z } from 'zod';

export const createSiteLogSchema = z.object({
  projectId: z.string().min(1),
  date: z.string().datetime().or(z.date()),
  weather: z.string().optional(),
  progressDescription: z.string().min(1),
  laborCount: z.number().int().nonnegative().optional(),
  status: z.string().optional(),
  safetyScore: z.number().min(0).max(100).optional(),
  machineryStatus: z.string().optional(),
  notes: z.string().optional(),
});

export const updateSiteLogSchema = createSiteLogSchema.partial();

export const createIssueTicketSchema = z.object({
  projectId: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
});

export const updateIssueTicketSchema = createIssueTicketSchema.partial().extend({
  resolution: z.string().optional(),
  status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']).optional(),
});

export const createInspectionSchema = z.object({
  projectId: z.string().min(1),
  title: z.string().min(1),
  type: z.string().optional(),
  scheduledAt: z.string().datetime().or(z.date()),
  findings: z.string().optional(),
  score: z.number().min(0).max(100).optional(),
});

export const updateInspectionSchema = createInspectionSchema.partial();
