import { z } from 'zod';

const requiredText = (label: string, min = 2) =>
  z.string().trim().min(min, `${label} must be at least ${min} characters`);

const phoneSchema = z
  .string()
  .trim()
  .refine((value) => {
    const digits = value.replace(/\D/g, '');
    return digits.length >= 10 && digits.length <= 15;
  }, 'Mobile number must contain 10 to 15 digits');

export const submitEnquirySchema = z.object({
  companyName: requiredText('Company name'),
  contactPerson: requiredText('Contact person'),
  email: z.string().trim().toLowerCase().email('Invalid email address'),
  phone: phoneSchema,
  city: requiredText('City'),
  state: requiredText('State'),
  country: requiredText('Country').default('India'),
  industry: requiredText('Industry'),
  companySize: requiredText('Company size'),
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
