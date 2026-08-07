import { Router } from 'express';
import { SalesController } from './sales.controller';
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
  createQuotationSchema,
  updateQuotationSchema,
  createSalesOrderSchema,
  updateSalesOrderSchema,
  createContractSchema,
  updateContractSchema,
} from './sales.schema';

const router = Router();

router.use(authenticate, resolveTenant, verifyTenantMembership);
router.use(requireEnabledModule('crm'));

// Quotations
router.get('/quotations', requirePermission(PERMISSIONS.SALES_READ), SalesController.getQuotations);
router.get('/quotations/:id', requirePermission(PERMISSIONS.SALES_READ), SalesController.getQuotationById);
router.post(
  '/quotations',
  requirePermission(PERMISSIONS.SALES_CREATE),
  validate(createQuotationSchema),
  auditLog('Quotation'),
  SalesController.createQuotation
);
router.patch(
  '/quotations/:id',
  requirePermission(PERMISSIONS.SALES_UPDATE),
  validate(updateQuotationSchema),
  auditLog('Quotation'),
  SalesController.updateQuotation
);
router.delete(
  '/quotations/:id',
  requirePermission(PERMISSIONS.SALES_DELETE),
  auditLog('Quotation'),
  SalesController.deleteQuotation
);
router.post(
  '/quotations/:id/send',
  requirePermission(PERMISSIONS.SALES_UPDATE),
  auditLog('Quotation'),
  SalesController.sendQuotation
);
router.post(
  '/quotations/:id/accept',
  requirePermission(PERMISSIONS.SALES_UPDATE),
  auditLog('Quotation'),
  SalesController.acceptQuotation
);
router.post(
  '/quotations/:id/reject',
  requirePermission(PERMISSIONS.SALES_UPDATE),
  auditLog('Quotation'),
  SalesController.rejectQuotation
);
router.post(
  '/quotations/:id/approve',
  requirePermission(PERMISSIONS.SALES_UPDATE),
  auditLog('Quotation'),
  SalesController.approveQuotation
);
router.post(
  '/quotations/:id/convert-to-order',
  requirePermission(PERMISSIONS.SALES_CREATE),
  auditLog('SalesOrder'),
  SalesController.convertToOrder
);

// Sales Orders
router.get('/orders', requirePermission(PERMISSIONS.SALES_READ), SalesController.getSalesOrders);
router.get('/orders/:id', requirePermission(PERMISSIONS.SALES_READ), SalesController.getSalesOrderById);
router.post(
  '/orders',
  requirePermission(PERMISSIONS.SALES_CREATE),
  validate(createSalesOrderSchema),
  auditLog('SalesOrder'),
  SalesController.createSalesOrder
);
router.patch(
  '/orders/:id',
  requirePermission(PERMISSIONS.SALES_UPDATE),
  validate(updateSalesOrderSchema),
  auditLog('SalesOrder'),
  SalesController.updateSalesOrder
);

// Contracts
router.get('/contracts', requirePermission(PERMISSIONS.SALES_READ), SalesController.getContracts);
router.get('/contracts/:id', requirePermission(PERMISSIONS.SALES_READ), SalesController.getContractById);
router.post(
  '/contracts',
  requirePermission(PERMISSIONS.SALES_CREATE),
  validate(createContractSchema),
  auditLog('Contract'),
  SalesController.createContract
);
router.patch(
  '/contracts/:id',
  requirePermission(PERMISSIONS.SALES_UPDATE),
  validate(updateContractSchema),
  auditLog('Contract'),
  SalesController.updateContract
);

export const salesRoutes = router;
