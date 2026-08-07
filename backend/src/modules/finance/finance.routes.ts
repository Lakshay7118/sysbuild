import { Router } from 'express';
import { FinanceController } from './finance.controller';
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
  createAccountSchema,
  createInvoiceSchema,
  updateInvoiceSchema,
  createPaymentSchema,
  createExpenseSchema,
  updateExpenseSchema,
  createTaxSchema,
} from './finance.schema';

const router = Router();

router.use(authenticate, resolveTenant, verifyTenantMembership);
router.use(requireEnabledModule('finance'));

// Dashboard
router.get('/dashboard', requirePermission(PERMISSIONS.FINANCE_READ), FinanceController.getDashboardStats);

// Accounts
router.get('/accounts', requirePermission(PERMISSIONS.FINANCE_READ), FinanceController.listAccounts);
router.post(
  '/accounts',
  requirePermission(PERMISSIONS.FINANCE_WRITE),
  validate(createAccountSchema),
  auditLog('Account'),
  FinanceController.createAccount
);
router.patch('/accounts/:id', requirePermission(PERMISSIONS.FINANCE_WRITE), auditLog('Account'), FinanceController.updateAccount);

// Invoices
router.get('/invoices', requirePermission(PERMISSIONS.FINANCE_READ), FinanceController.listInvoices);
router.get('/invoices/:id', requirePermission(PERMISSIONS.FINANCE_READ), FinanceController.getInvoiceById);
router.post(
  '/invoices',
  requirePermission(PERMISSIONS.FINANCE_WRITE),
  validate(createInvoiceSchema),
  auditLog('Invoice'),
  FinanceController.createInvoice
);
router.patch(
  '/invoices/:id',
  requirePermission(PERMISSIONS.FINANCE_WRITE),
  validate(updateInvoiceSchema),
  auditLog('Invoice'),
  FinanceController.updateInvoice
);
router.delete('/invoices/:id', requirePermission(PERMISSIONS.FINANCE_DELETE), auditLog('Invoice'), FinanceController.deleteInvoice);
router.post('/invoices/:id/send', requirePermission(PERMISSIONS.FINANCE_WRITE), auditLog('Invoice'), FinanceController.sendInvoice);
router.post(
  '/invoices/:id/payments',
  requirePermission(PERMISSIONS.FINANCE_WRITE),
  validate(createPaymentSchema),
  auditLog('InvoicePayment'),
  FinanceController.recordPayment
);

// Expenses
router.get('/expenses', requirePermission(PERMISSIONS.FINANCE_READ), FinanceController.listExpenses);
router.get('/expenses/:id', requirePermission(PERMISSIONS.FINANCE_READ), FinanceController.getExpenseById);
router.post(
  '/expenses',
  requirePermission(PERMISSIONS.FINANCE_WRITE),
  validate(createExpenseSchema),
  auditLog('Expense'),
  FinanceController.createExpense
);
router.patch(
  '/expenses/:id',
  requirePermission(PERMISSIONS.FINANCE_WRITE),
  validate(updateExpenseSchema),
  auditLog('Expense'),
  FinanceController.updateExpense
);
router.delete('/expenses/:id', requirePermission(PERMISSIONS.FINANCE_DELETE), auditLog('Expense'), FinanceController.deleteExpense);
router.post('/expenses/:id/approve', requirePermission(PERMISSIONS.FINANCE_WRITE), auditLog('Expense'), FinanceController.approveExpense);

// Taxes
router.get('/taxes', requirePermission(PERMISSIONS.FINANCE_READ), FinanceController.listTaxes);
router.post('/taxes', requirePermission(PERMISSIONS.FINANCE_WRITE), validate(createTaxSchema), auditLog('Tax'), FinanceController.createTax);
router.patch('/taxes/:id', requirePermission(PERMISSIONS.FINANCE_WRITE), auditLog('Tax'), FinanceController.updateTax);

export const financeRoutes = router;
