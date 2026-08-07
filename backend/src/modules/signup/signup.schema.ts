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

export const createVisitorSignupSchema = z.object({
  fullName: requiredText('Full name'),
  companyName: requiredText('Company name'),
  email: z.string().trim().toLowerCase().email('Invalid email address'),
  phone: phoneSchema,
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/[0-9]/, 'Password must contain a number')
    .regex(/[^A-Za-z0-9]/, 'Password must contain a special character'),
  demoDate: z.string().optional(),
  demoTime: z.string().optional(),
});

export const signupPaginationSchema = z.object({
  page: z.coerce.number().optional().default(1),
  limit: z.coerce.number().optional().default(20),
  search: z.string().optional(),
  status: z.string().optional(),
  sortBy: z.string().optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});
