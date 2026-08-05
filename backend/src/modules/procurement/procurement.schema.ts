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

export const createMaterialReturnSchema = z.object({
  purchaseOrderId: z.string().optional(),
  goodsReceiptId: z.string().optional(),
  poNumber: z.string().optional(),
  grnNumber: z.string().optional(),
  vendorName: z.string().optional(),
  itemDescription: z.string().min(1, 'Returned item is required'),
  quantityReturned: z.number().positive('Returned quantity must be positive'),
  unit: z.string().optional(),
  reason: z.enum(['DAMAGED', 'WRONG_ITEM', 'SUBSTANDARD', 'EXCESS_DELIVERY']),
  creditAmount: z.number().nonnegative().optional(),
});

export const updateMaterialReturnSchema = z.object({
  status: z.enum(['RAISED', 'PICKED_UP', 'CREDIT_NOTE_ISSUED', 'CLOSED']).optional(),
  creditNoteNumber: z.string().optional(),
  creditAmount: z.number().nonnegative().optional(),
});

export const createSupplierQuoteSchema = z.object({
  materialName: z.string().min(1, 'Material name is required'),
  quantity: z.number().positive('Quantity must be positive'),
  unit: z.string().optional(),
  project: z.string().optional(),
  quotes: z.array(z.object({
    vendorName: z.string().min(1),
    unitRate: z.number().nonnegative(),
    totalAmount: z.number().nonnegative(),
    deliveryDays: z.number().nonnegative().optional(),
    validUntil: z.string().optional(),
    rank: z.enum(['L1', 'L2', 'L3']).optional(),
    isWinner: z.boolean().optional(),
  })).optional(),
});

export const awardSupplierQuoteSchema = z.object({
  vendorName: z.string().min(1, 'Vendor name is required'),
});

export const createWarehouseBinSchema = z.object({
  warehouseId: z.string().min(1, 'Warehouse ID is required'),
  code: z.string().min(1, 'Bin code is required'),
});

export const createWarehouseTransferSchema = z.object({
  fromWarehouseId: z.string().min(1, 'Source warehouse is required'),
  toWarehouseId: z.string().min(1, 'Destination warehouse is required'),
  itemName: z.string().min(1, 'Item name is required'),
  quantity: z.number().positive('Quantity must be positive'),
  status: z.enum(['DISPATCHED', 'IN_TRANSIT', 'RECEIVED']).optional(),
});

export const updateWarehouseTransferSchema = z.object({
  status: z.enum(['DISPATCHED', 'IN_TRANSIT', 'RECEIVED']),
});
