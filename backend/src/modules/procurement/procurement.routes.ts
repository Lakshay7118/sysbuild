import { Router } from 'express';
import { ProcurementController } from './procurement.controller';
import {
  authenticate,
  resolveTenant,
  verifyTenantMembership,
  requirePermission,
  requireEnabledModule,
  PERMISSIONS,
  validate,
  auditLog,
} from '../../shared/middlewares';
import {
  createVendorSchema,
  updateVendorSchema,
  createPurchaseRequestSchema,
  createPurchaseOrderSchema,
  updatePurchaseOrderSchema,
  createGoodsReceiptSchema,
  createVendorBillSchema,
  createMaterialReturnSchema,
  updateMaterialReturnSchema,
  createSupplierQuoteSchema,
  awardSupplierQuoteSchema,
  createWarehouseBinSchema,
  createWarehouseTransferSchema,
  updateWarehouseTransferSchema,
} from './procurement.schema';

const router = Router();

router.use(authenticate, resolveTenant, verifyTenantMembership);
router.use(requireEnabledModule('procurement'));

// Dashboard
router.get('/dashboard', requirePermission(PERMISSIONS.PROCUREMENT_READ), ProcurementController.getDashboardStats);

// Vendors
router.get('/vendors', requirePermission(PERMISSIONS.PROCUREMENT_READ), ProcurementController.listVendors);
router.post(
  '/vendors',
  requirePermission(PERMISSIONS.PROCUREMENT_WRITE),
  validate(createVendorSchema),
  auditLog('Vendor'),
  ProcurementController.createVendor
);
router.get('/vendors/:id', requirePermission(PERMISSIONS.PROCUREMENT_READ), ProcurementController.getVendorById);
router.patch(
  '/vendors/:id',
  requirePermission(PERMISSIONS.PROCUREMENT_WRITE),
  validate(updateVendorSchema),
  auditLog('Vendor'),
  ProcurementController.updateVendor
);
router.delete(
  '/vendors/:id',
  requirePermission(PERMISSIONS.PROCUREMENT_DELETE),
  auditLog('Vendor'),
  ProcurementController.deleteVendor
);

// Purchase Requests
router.get('/requests', requirePermission(PERMISSIONS.PROCUREMENT_READ), ProcurementController.listPurchaseRequests);
router.post(
  '/requests',
  requirePermission(PERMISSIONS.PROCUREMENT_WRITE),
  validate(createPurchaseRequestSchema),
  auditLog('PurchaseRequest'),
  ProcurementController.createPurchaseRequest
);
router.patch(
  '/requests/:id/status',
  requirePermission(PERMISSIONS.PROCUREMENT_APPROVE),
  auditLog('PurchaseRequest'),
  ProcurementController.updatePurchaseRequestStatus
);
router.patch(
  '/requests/:id/approve',
  requirePermission(PERMISSIONS.PROCUREMENT_APPROVE),
  auditLog('PurchaseRequest'),
  ProcurementController.approvePurchaseRequest
);
router.patch(
  '/requests/:id/reject',
  requirePermission(PERMISSIONS.PROCUREMENT_APPROVE),
  auditLog('PurchaseRequest'),
  ProcurementController.rejectPurchaseRequest
);

// Purchase Orders
router.get('/orders', requirePermission(PERMISSIONS.PROCUREMENT_READ), ProcurementController.listPurchaseOrders);
router.post(
  '/orders',
  requirePermission(PERMISSIONS.PROCUREMENT_WRITE),
  validate(createPurchaseOrderSchema),
  auditLog('PurchaseOrder'),
  ProcurementController.createPurchaseOrder
);
router.get('/orders/:id', requirePermission(PERMISSIONS.PROCUREMENT_READ), ProcurementController.getPurchaseOrderById);
router.patch(
  '/orders/:id',
  requirePermission(PERMISSIONS.PROCUREMENT_WRITE),
  validate(updatePurchaseOrderSchema),
  auditLog('PurchaseOrder'),
  ProcurementController.updatePurchaseOrder
);
router.post(
  '/orders/:id/send',
  requirePermission(PERMISSIONS.PROCUREMENT_WRITE),
  auditLog('PurchaseOrder'),
  ProcurementController.sendPurchaseOrder
);

// Goods Receipts
router.get('/receipts', requirePermission(PERMISSIONS.PROCUREMENT_READ), ProcurementController.listGoodsReceipts);
router.get('/orders/:poId/receipts', requirePermission(PERMISSIONS.PROCUREMENT_READ), ProcurementController.listGoodsReceipts);
router.patch('/receipts/status', requirePermission(PERMISSIONS.PROCUREMENT_WRITE), ProcurementController.updateGoodsReceiptStatus);
router.post(
  '/receipts',
  requirePermission(PERMISSIONS.PROCUREMENT_WRITE),
  validate(createGoodsReceiptSchema),
  auditLog('GoodsReceipt'),
  ProcurementController.createGoodsReceipt
);

// Vendor Bills
router.get('/bills', requirePermission(PERMISSIONS.PROCUREMENT_READ), ProcurementController.listVendorBills);
router.post(
  '/bills',
  requirePermission(PERMISSIONS.PROCUREMENT_WRITE),
  validate(createVendorBillSchema),
  auditLog('VendorBill'),
  ProcurementController.createVendorBill
);
router.patch(
  '/bills/:id/approve',
  requirePermission(PERMISSIONS.PROCUREMENT_APPROVE),
  auditLog('VendorBill'),
  ProcurementController.approveVendorBill
);
router.patch(
  '/bills/:id/pay',
  requirePermission(PERMISSIONS.PROCUREMENT_APPROVE),
  auditLog('VendorBill'),
  ProcurementController.payVendorBill
);

// Material Returns
router.get('/returns', requirePermission(PERMISSIONS.PROCUREMENT_READ), ProcurementController.listMaterialReturns);
router.post(
  '/returns',
  requirePermission(PERMISSIONS.PROCUREMENT_WRITE),
  validate(createMaterialReturnSchema),
  auditLog('ProcurementReturn'),
  ProcurementController.createMaterialReturn
);
router.patch(
  '/returns/:id',
  requirePermission(PERMISSIONS.PROCUREMENT_WRITE),
  validate(updateMaterialReturnSchema),
  auditLog('ProcurementReturn'),
  ProcurementController.updateMaterialReturn
);

// Supplier Quote Comparisons / RFQs
router.get('/supplier-quotes', requirePermission(PERMISSIONS.PROCUREMENT_READ), ProcurementController.listSupplierQuotes);
router.post(
  '/supplier-quotes',
  requirePermission(PERMISSIONS.PROCUREMENT_WRITE),
  validate(createSupplierQuoteSchema),
  auditLog('SupplierQuoteComparison'),
  ProcurementController.createSupplierQuote
);
router.patch(
  '/supplier-quotes/:id/award',
  requirePermission(PERMISSIONS.PROCUREMENT_APPROVE),
  validate(awardSupplierQuoteSchema),
  auditLog('SupplierQuoteComparison'),
  ProcurementController.awardSupplierQuote
);

// Warehouse Bins & Transfers
router.get('/warehouse-bins', requirePermission(PERMISSIONS.PROCUREMENT_READ), ProcurementController.listWarehouseBins);
router.post(
  '/warehouse-bins',
  requirePermission(PERMISSIONS.PROCUREMENT_WRITE),
  validate(createWarehouseBinSchema),
  auditLog('WarehouseBin'),
  ProcurementController.createWarehouseBin
);
router.get('/warehouse-transfers', requirePermission(PERMISSIONS.PROCUREMENT_READ), ProcurementController.listWarehouseTransfers);
router.post(
  '/warehouse-transfers',
  requirePermission(PERMISSIONS.PROCUREMENT_WRITE),
  validate(createWarehouseTransferSchema),
  auditLog('WarehouseTransfer'),
  ProcurementController.createWarehouseTransfer
);
router.patch(
  '/warehouse-transfers/:id',
  requirePermission(PERMISSIONS.PROCUREMENT_WRITE),
  validate(updateWarehouseTransferSchema),
  auditLog('WarehouseTransfer'),
  ProcurementController.updateWarehouseTransfer
);

export const procurementRoutes = router;
