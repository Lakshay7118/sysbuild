import { z } from 'zod';

const cmsSectionSchema = z.object({
  id: z.string().min(1, 'Section id is required'),
  name: z.string().min(1, 'Section name is required').optional(),
  enabled: z.boolean().optional(),
  data: z.record(z.any()).default({}),
});

const cmsPageDataSchema = z.object({
  version: z.number().int().positive().optional(),
  pageTitle: z.string().optional(),
  sections: z.array(cmsSectionSchema).min(1, 'At least one section is required'),
});

export const updateDraftPageSchema = z.object({
  title: z.string().optional(),
  draftData: cmsPageDataSchema,
});

export const validateDraftPageSchema = z.object({
  draftData: cmsPageDataSchema,
});

export type UpdateDraftPageInput = z.infer<typeof updateDraftPageSchema>;
