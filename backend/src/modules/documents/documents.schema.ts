import { z } from 'zod';

const emptyStringToUndefined = (value: unknown) => (value === '' ? undefined : value);

const tagsSchema = z.preprocess((value) => {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return value;

  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Fall back to comma-separated tags from form submissions.
  }

  return value.split(',').map((tag) => tag.trim()).filter(Boolean);
}, z.array(z.string()).optional());

export const createDocumentSchema = z.object({
  projectId: z.preprocess(emptyStringToUndefined, z.string().optional()),
  name: z.string().min(1),
  type: z.preprocess(emptyStringToUndefined, z.string().optional()),
  version: z.preprocess(emptyStringToUndefined, z.string().optional()),
  category: z.preprocess(emptyStringToUndefined, z.string().optional()),
  tags: tagsSchema,
  fileUrl: z.preprocess(emptyStringToUndefined, z.string().url().optional()),
  fileSize: z.preprocess(emptyStringToUndefined, z.coerce.number().int().nonnegative().optional()),
  mimeType: z.preprocess(emptyStringToUndefined, z.string().optional()),
});

export const updateDocumentSchema = createDocumentSchema.partial();
