import { Router } from 'express';
import { BillingController } from './billing.controller';
import { optionalAuth } from '../../shared/middlewares/auth.middleware';
import { AppError } from '../../shared/utils/errors';
import { Request, Response, NextFunction } from 'express';
import { env } from '../../shared/config/env';

// Super Admin guard middleware
function requireSuperAdmin(req: Request, _res: Response, next: NextFunction) {
  if (env.DISABLE_AUTH && env.NODE_ENV !== 'production') return next();
  if (!req.user) return next(AppError.unauthorized());
  if (!req.user.isSuperAdmin) return next(AppError.forbidden('Super Admin access required'));
  next();
}

export const billingRouter = Router();

// Apply auth + super admin guard to all routes
billingRouter.use(optionalAuth, requireSuperAdmin);

// ── Dashboard
billingRouter.get('/stats', BillingController.getDashboardStats);

// ── Plans
billingRouter.get('/plans', BillingController.getPlans);
billingRouter.get('/plans/:id', BillingController.getPlanById);
billingRouter.post('/plans', BillingController.createPlan);
billingRouter.patch('/plans/:id', BillingController.updatePlan);
billingRouter.post('/plans/:id/duplicate', BillingController.duplicatePlan);
billingRouter.delete('/plans/:id', BillingController.deletePlan);

// ── Active Subscriptions
billingRouter.get('/subscriptions', BillingController.getActiveSubscriptions);
billingRouter.get('/subscriptions/:id', BillingController.getSubscriptionById);
billingRouter.patch('/subscriptions/:id/change-plan', BillingController.changeSubscriptionPlan);
billingRouter.patch('/subscriptions/:id/pause', BillingController.pauseSubscription);
billingRouter.patch('/subscriptions/:id/resume', BillingController.resumeSubscription);
billingRouter.patch('/subscriptions/:id/cancel', BillingController.cancelSubscription);
billingRouter.patch('/subscriptions/:id/extend', BillingController.extendSubscription);

// ── Trial Companies
billingRouter.get('/trials', BillingController.getTrialCompanies);
billingRouter.post('/trials/:id/extend', BillingController.extendTrial);
billingRouter.post('/trials/:id/convert', BillingController.convertTrialToPaid);

// ── Transactions
billingRouter.get('/transactions', BillingController.getTransactions);
billingRouter.get('/transactions/:id', BillingController.getTransactionById);

// ── Failed Payments
billingRouter.get('/failed-payments', BillingController.getFailedPayments);

// ── Pending Payments
billingRouter.get('/pending-payments', BillingController.getPendingPayments);

// ── Invoices
billingRouter.get('/invoices', BillingController.getInvoices);
billingRouter.get('/invoices/:id', BillingController.getInvoiceById);

// ── Refunds
billingRouter.get('/refunds', BillingController.getRefunds);

// ── Payment Logs
billingRouter.get('/payment-logs', BillingController.getPaymentLogs);

// ── Razorpay Webhooks monitoring
billingRouter.get('/webhooks', BillingController.getWebhooks);
billingRouter.post('/webhooks/:id/reprocess', BillingController.reprocessWebhook);

// ── Billing Settings
billingRouter.get('/billing-settings', BillingController.getBillingSettings);
billingRouter.patch('/billing-settings', BillingController.updateBillingSettings);
