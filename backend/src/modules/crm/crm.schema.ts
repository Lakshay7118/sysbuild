import { z } from 'zod';

export const createLeadSchema = z.object({
  companyName: z.string().min(1, 'Company name is required'),
  contactPerson: z.string().min(1, 'Contact person is required'),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  stage: z.string().optional(),
  source: z.string().optional(),
  priority: z.string().optional(),
  estimatedValue: z.number().min(0).optional(),
  notes: z.string().optional(),
});

export const updateLeadSchema = createLeadSchema.partial();

export const convertLeadSchema = z.object({});

export const createOpportunitySchema = z.object({
  leadId: z.string().uuid().optional(),
  customerId: z.string().uuid().optional(),
  title: z.string().min(1, 'Title is required'),
  stage: z.string().optional(),
  probability: z.number().min(0).max(100).optional(),
  expectedRevenue: z.number().min(0).optional(),
  closeDate: z.string().datetime().optional(),
  notes: z.string().optional(),
});

export const updateOpportunitySchema = createOpportunitySchema.partial();

export const createCustomerSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  code: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
  taxId: z.string().optional(),
  website: z.string().url().optional().or(z.literal('')),
  notes: z.string().optional(),
});

export const updateCustomerSchema = createCustomerSchema.partial();

export const createContactSchema = z.object({
  customerId: z.string().uuid(),
  name: z.string().min(1, 'Name is required'),
  title: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  isPrimary: z.boolean().optional(),
});

export const createActivitySchema = z.object({
  leadId: z.string().uuid().optional(),
  opportunityId: z.string().uuid().optional(),
  type: z.string(),
  subject: z.string().min(1, 'Subject is required'),
  description: z.string().optional(),
  dueDate: z.string().datetime().optional(),
  status: z.string().optional(),
});

export const createNoteSchema = z.object({
  leadId: z.string().uuid().optional(),
  entityType: z.string().optional(),
  entityId: z.string().uuid().optional(),
  content: z.string().min(1, 'Content is required'),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  search: z.string().optional(),
  stage: z.string().optional(),
  source: z.string().optional(),
  priority: z.string().optional(),
});
