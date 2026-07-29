import { z } from 'zod';

export const createVendorSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  code: z.string().optional(),
  contactPerson: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  category: z.string().optional(),
});

export const updateVendorSchema = createVendorSchema.partial();

export const createPurchaseRequestSchema = z.object({
  projectId: z.string().optional(),
  boqItemId: z.string().optional(),
  itemId: z.string().optional(),
  itemName: z.string().min(1, 'Item name is required'),
  quantity: z.number().positive(),
  unit: z.string().min(1, 'Unit is required'),
  estimatedCost: z.number().nonnegative().optional(),
  notes: z.string().optional(),
});

export const updatePurchaseRequestSchema = createPurchaseRequestSchema.partial();

export const createPurchaseOrderSchema = z.object({
  vendorId: z.string().min(1, 'Vendor ID is required'),
  totalAmount: z.number().nonnegative('Total amount must be non-negative'),
  tax: z.number().nonnegative().optional(),
  items: z.array(z.any()).optional(),
  notes: z.string().optional(),
});

export const updatePurchaseOrderSchema = createPurchaseOrderSchema.partial();

export const createGoodsReceiptSchema = z.object({
  purchaseOrderId: z.string().min(1, 'Purchase Order ID is required'),
  receivedDate: z.string().optional(),
  items: z.array(z.any()).optional(),
  notes: z.string().optional(),
});

export const createVendorBillSchema = z.object({
  vendorId: z.string().min(1, 'Vendor ID is required'),
  purchaseOrderId: z.string().optional(),
  amount: z.number().nonnegative(),
  tax: z.number().nonnegative().optional(),
  dueDate: z.string().optional(),
});
