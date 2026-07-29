import { z } from 'zod';

export const updateDraftPageSchema = z.object({
  title: z.string().optional(),
  draftData: z.record(z.any()),
});

export const validateDraftPageSchema = z.object({
  draftData: z.record(z.any()),
});

export type UpdateDraftPageInput = z.infer<typeof updateDraftPageSchema>;
