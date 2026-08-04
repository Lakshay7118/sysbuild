import { z } from 'zod';

export const createQuotationSchema = z.object({
  quoteNumber: z.string().optional(),
  leadId: z.string().optional(),
  opportunityId: z.string().optional(),
  customerId: z.string().optional(),
  title: z.string().optional(),
  clientName: z.string().optional(),
  amount: z.coerce.number().optional(),
  totalAmount: z.coerce.number().optional(),
  tax: z.coerce.number().optional().default(0),
  discount: z.coerce.number().optional().default(0),
  items: z.any().optional(),
  status: z.string().optional(),
  validUntil: z.string().optional(),
  notes: z.string().optional(),
});

export const updateQuotationSchema = createQuotationSchema.partial();

export const createSalesOrderSchema = z.object({
  quotationId: z.string().optional(),
  customerId: z.string().optional(),
  totalAmount: z.coerce.number().optional(),
  tax: z.coerce.number().optional().default(0),
  items: z.any().optional(),
  notes: z.string().optional(),
});

export const updateSalesOrderSchema = createSalesOrderSchema.partial();

export const createContractSchema = z.object({
  customerId: z.string().optional(),
  projectId: z.string().optional(),
  title: z.string().optional(),
  value: z.coerce.number().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  terms: z.string().optional(),
});

export const updateContractSchema = createContractSchema.partial();
