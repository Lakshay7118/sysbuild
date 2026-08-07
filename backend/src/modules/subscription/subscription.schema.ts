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

export const createSubscriptionOrderSchema = z.object({
  fullName: requiredText('Full name'),
  companyName: requiredText('Company name'),
  email: z.string().trim().toLowerCase().email('Invalid email address'),
  phone: phoneSchema,
  planId: z.string().min(1, 'Plan is required'),
  planName: requiredText('Plan name'),
  amount: z.number().positive('Amount must be positive'), // Amount in INR
});

export const verifySubscriptionPaymentSchema = z.object({
  razorpayOrderId: z.string().min(1, 'Razorpay Order ID is required'),
  razorpayPaymentId: z.string().min(1, 'Razorpay Payment ID is required'),
  razorpaySignature: z.string().min(1, 'Razorpay Signature is required'),
  idempotencyKey: z.string().min(1, 'Idempotency Key is required'),
});

export type CreateSubscriptionOrderInput = z.infer<typeof createSubscriptionOrderSchema>;
export type VerifySubscriptionPaymentInput = z.infer<typeof verifySubscriptionPaymentSchema>;
