import { z } from 'zod';

export const updateUserSchema = z.object({
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  phone: z.string().optional(),
  avatar: z.string().optional(),
  status: z.enum(['active', 'suspended', 'inactive']).optional(),
});

export const createRoleSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  slug: z.string().min(1, 'Slug is required'),
  description: z.string().optional(),
  permissions: z.array(z.string()),
});

export const updateRoleSchema = createRoleSchema.partial();

export const updateTenantSettingsSchema = z.object({
  name: z.string().optional(),
  logo: z.string().optional(),
  settings: z.record(z.any()).optional(),
  branding: z.record(z.any()).optional(),
  subscriptionTier: z.string().optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().optional(),
  roleId: z.string().optional(),
});
