import { z } from 'zod';

export const submitEnquirySchema = z.object({
  companyName: z.string().min(1, 'Company Name is required'),
  contactPerson: z.string().min(1, 'Contact Person is required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional().default('India'),
  industry: z.string().optional(),
  companySize: z.string().optional(),
  message: z.string().optional(),
  interestedModules: z.array(z.string()).optional().default([]),
  source: z.string().optional().default('Website'),
});

export const updateEnquirySchema = z.object({
  status: z
    .enum([
      'NEW',
      'CONTACTED',
      'QUALIFIED',
      'DEMO_SCHEDULED',
      'PROPOSAL_SENT',
      'NEGOTIATION',
      'CONVERTED',
      'CONVERT',
      'APPROVED',
      'CLOSED_LOST',
      'SPAM',
    ])
    .optional(),
  assignedToId: z.string().nullable().optional(),
  notes: z.string().optional(),
});

export const enquiryFilterSchema = z.object({
  page: z.coerce.number().optional().default(1),
  limit: z.coerce.number().optional().default(10),
  search: z.string().optional(),
  status: z.string().optional(),
  industry: z.string().optional(),
  sortBy: z.string().optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});
