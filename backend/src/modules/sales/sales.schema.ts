import { z } from 'zod';

export const createQuotationSchema = z.object({
  body: z.object({
    leadId: z.string().uuid().optional(),
    opportunityId: z.string().uuid().optional(),
    customerId: z.string().uuid().optional(),
    title: z.string().min(1).optional(),
    amount: z.number().min(0),
    tax: z.number().min(0).optional().default(0),
    discount: z.number().min(0).optional().default(0),
    items: z.array(z.any()), // JSON array
    validUntil: z.string().datetime().optional(),
    notes: z.string().optional(),
  })
});

export const updateQuotationSchema = z.object({
  body: createQuotationSchema.shape.body.partial()
});

export const createSalesOrderSchema = z.object({
  body: z.object({
    quotationId: z.string().uuid().optional(),
    customerId: z.string().uuid(),
    totalAmount: z.number().min(0),
    tax: z.number().min(0).optional().default(0),
    items: z.array(z.any()),
    notes: z.string().optional(),
  })
});

export const updateSalesOrderSchema = z.object({
  body: createSalesOrderSchema.shape.body.partial().extend({
    status: z.enum(['DRAFT', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']).optional()
  })
});

export const createContractSchema = z.object({
  body: z.object({
    customerId: z.string().uuid(),
    projectId: z.string().uuid().optional(),
    title: z.string().min(1),
    value: z.number().min(0),
    startDate: z.string().datetime(),
    endDate: z.string().datetime().optional(),
    terms: z.string().optional(),
  })
});

export const updateContractSchema = z.object({
  body: createContractSchema.shape.body.partial().extend({
    status: z.enum(['DRAFT', 'ACTIVE', 'COMPLETED', 'TERMINATED']).optional()
  })
});
