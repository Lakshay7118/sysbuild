import { z } from 'zod';

export const createAccountSchema = z.object({
  code: z.string().min(1, 'Code is required'),
  name: z.string().min(1, 'Name is required'),
  type: z.enum(['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE']),
  balance: z.number().optional().default(0),
  currency: z.string().optional().default('USD')
});

export const updateAccountSchema = createAccountSchema.partial();

export const createInvoiceSchema = z.object({
  projectId: z.string().uuid().optional(),
  customerId: z.string().uuid().optional(),
  title: z.string().optional(),
  amount: z.number().min(0, 'Amount must be positive'),
  tax: z.number().min(0).optional().default(0),
  discount: z.number().min(0).optional().default(0),
  items: z.array(
    z.object({
      description: z.string(),
      quantity: z.number(),
      unitPrice: z.number(),
      total: z.number()
    })
  ).min(1, 'At least one item is required'),
  dueDate: z.string().datetime(),
  notes: z.string().optional()
});

export const updateInvoiceSchema = createInvoiceSchema.partial();

export const createPaymentSchema = z.object({
  amount: z.number().min(0.01, 'Amount must be greater than 0'),
  paymentDate: z.string().datetime(),
  method: z.string().optional(),
  reference: z.string().optional(),
  notes: z.string().optional()
});

export const createExpenseSchema = z.object({
  projectId: z.string().uuid().optional(),
  category: z.string().min(1, 'Category is required'),
  amount: z.number().min(0.01, 'Amount must be greater than 0'),
  description: z.string().optional(),
  date: z.string().datetime(),
  status: z.string().optional().default('PENDING'),
  receiptUrl: z.string().url().optional()
});

export const updateExpenseSchema = createExpenseSchema.partial();

export const createTaxSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  code: z.string().min(1, 'Code is required'),
  rate: z.number().min(0, 'Rate must be positive')
});

export const updateTaxSchema = createTaxSchema.partial();
