import { z } from 'zod';

export const createDocumentSchema = z.object({
  projectId: z.string().uuid().optional(),
  name: z.string().min(1),
  type: z.string().optional(),
  version: z.string().optional(),
  category: z.string().optional(),
  tags: z.array(z.string()).optional(),
  fileUrl: z.string().url().optional(), // In a real app this might come from file upload middleware
});

export const updateDocumentSchema = createDocumentSchema.partial();
