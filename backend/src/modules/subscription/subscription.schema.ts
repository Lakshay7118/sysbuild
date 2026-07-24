import { z } from 'zod';

export const createSubscriptionOrderSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  companyName: z.string().min(2, 'Company name is required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional(),
  planId: z.enum(['starter', 'professional', 'enterprise']),
  planName: z.string(),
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
