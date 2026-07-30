import { Router } from 'express';
import { ProcurementController } from './procurement.controller';
import {
  authenticate,
  resolveTenant,
  verifyTenantMembership,
  requirePermission,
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
} from './procurement.schema';

const router = Router();

router.use(authenticate, resolveTenant, verifyTenantMembership);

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

export const procurementRoutes = router;
