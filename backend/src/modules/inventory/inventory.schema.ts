import { z } from 'zod';

export const createWarehouseSchema = z.object({
  body: z.object({
    code: z.string().min(1, 'Warehouse code is required'),
    name: z.string().min(1, 'Warehouse name is required'),
    location: z.string().optional(),
  }),
});

export const updateWarehouseSchema = z.object({
  body: z.object({
    code: z.string().min(1).optional(),
    name: z.string().min(1).optional(),
    location: z.string().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const createItemSchema = z.object({
  body: z.object({
    sku: z.string().optional(),
    itemName: z.string().min(1, 'Item name is required'),
    category: z.string().min(1, 'Category is required'),
    stockLevel: z.number().min(0).optional().default(0),
    unit: z.string().min(1, 'Unit is required'),
    minStock: z.number().min(0).optional().default(0),
    unitPrice: z.number().min(0).optional().default(0),
    warehouseId: z.string().uuid('Invalid warehouse ID'),
  }),
});

export const updateItemSchema = z.object({
  body: z.object({
    sku: z.string().optional(),
    itemName: z.string().min(1).optional(),
    category: z.string().min(1).optional(),
    unit: z.string().min(1).optional(),
    minStock: z.number().min(0).optional(),
    unitPrice: z.number().min(0).optional(),
    warehouseId: z.string().uuid().optional(),
  }),
});

export const createStockMovementSchema = z.object({
  body: z.object({
    itemId: z.string().uuid('Invalid item ID'),
    type: z.enum(['IN', 'OUT', 'TRANSFER', 'ADJUSTMENT']),
    quantity: z.number().positive('Quantity must be positive'),
    reference: z.string().optional(),
    notes: z.string().optional(),
  }),
});
