import { Request, Response, NextFunction } from 'express';
import { BillingService } from './billing.service';

// Safely coerce Express query params to string
const qs = (v: any): string | undefined => {
  if (typeof v === 'string') return v;
  if (Array.isArray(v) && typeof v[0] === 'string') return v[0];
  return undefined;
};

function paginate(req: Request) {
  return {
    page: Math.max(1, parseInt(req.query.page as string) || 1),
    limit: Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20)),
  };
}

export class BillingController {

  // ── Plans ──────────────────────────────────────────────────────────────────

  static async getPlans(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit } = paginate(req);
      const result = await BillingService.getPlans({
        page, limit,
        status: qs(req.query.status),
        search: qs(req.query.search),
      });
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }

  static async getPlanById(req: Request, res: Response, next: NextFunction) {
    try {
      const plan = await BillingService.getPlanById(req.params.id as string);
      res.json({ success: true, data: plan });
    } catch (e) { next(e); }
  }

  static async createPlan(req: Request, res: Response, next: NextFunction) {
    try {
      const plan = await BillingService.createPlan(req.body);
      res.status(201).json({ success: true, data: plan });
    } catch (e) { next(e); }
  }

  static async updatePlan(req: Request, res: Response, next: NextFunction) {
    try {
      const plan = await BillingService.updatePlan(req.params.id as string, req.body);
      res.json({ success: true, data: plan });
    } catch (e) { next(e); }
  }

  static async duplicatePlan(req: Request, res: Response, next: NextFunction) {
    try {
      const plan = await BillingService.duplicatePlan(req.params.id as string);
      res.status(201).json({ success: true, data: plan });
    } catch (e) { next(e); }
  }

  static async deletePlan(req: Request, res: Response, next: NextFunction) {
    try {
      await BillingService.deletePlan(req.params.id as string);
      res.json({ success: true, message: 'Plan deleted permanently' });
    } catch (e) { next(e); }
  }

  // ── Active Subscriptions ───────────────────────────────────────────────────

  static async getActiveSubscriptions(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit } = paginate(req);
      const result = await BillingService.getActiveSubscriptions({
        page, limit,
        search: qs(req.query.search),
        status: qs(req.query.status),
        billingCycle: qs(req.query.billingCycle),
        planId: qs(req.query.planId),
        sortBy: qs(req.query.sortBy),
        sortOrder: (qs(req.query.sortOrder) as 'asc' | 'desc') ?? 'desc',
      });
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }

  static async getSubscriptionById(req: Request, res: Response, next: NextFunction) {
    try {
      const sub = await BillingService.getSubscriptionById(req.params.id as string);
      res.json({ success: true, data: sub });
    } catch (e) { next(e); }
  }

  static async changeSubscriptionPlan(req: Request, res: Response, next: NextFunction) {
    try {
      const { planId } = req.body;
      const result = await BillingService.changeSubscriptionPlan(req.params.id as string, planId, req.user!.userId);
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }

  static async pauseSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await BillingService.pauseSubscription(req.params.id as string, req.user!.userId);
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }

  static async resumeSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await BillingService.resumeSubscription(req.params.id as string, req.user!.userId);
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }

  static async cancelSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      const { reason } = req.body;
      const result = await BillingService.cancelSubscription(req.params.id as string, reason ?? 'Cancelled by admin', req.user!.userId);
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }

  static async extendSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      const { days } = req.body;
      const result = await BillingService.extendSubscription(req.params.id as string, parseInt(days), req.user!.userId);
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }

  // ── Trial Companies ────────────────────────────────────────────────────────

  static async getTrialCompanies(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit } = paginate(req);
      const result = await BillingService.getTrialCompanies({
        page, limit,
        search: qs(req.query.search),
        status: qs(req.query.status),
      });
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }

  static async extendTrial(req: Request, res: Response, next: NextFunction) {
    try {
      const { days, reason } = req.body;
      const result = await BillingService.extendTrial(req.params.id as string, parseInt(days), reason ?? 'Admin extension', req.user!.userId);
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }

  static async convertTrialToPaid(req: Request, res: Response, next: NextFunction) {
    try {
      const { planId, billingCycle } = req.body;
      const result = await BillingService.convertTrialToPaid(req.params.id as string, planId, billingCycle ?? 'MONTHLY', req.user!.userId);
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }

  // ── Transactions ───────────────────────────────────────────────────────────

  static async getTransactions(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit } = paginate(req);
      const result = await BillingService.getTransactions({
        page, limit,
        search: qs(req.query.search),
        status: qs(req.query.status),
        tenantId: qs(req.query.tenantId),
        startDate: req.query.startDate ? new Date(qs(req.query.startDate)!) : undefined,
        endDate: req.query.endDate ? new Date(qs(req.query.endDate)!) : undefined,
        sortBy: qs(req.query.sortBy),
        sortOrder: qs(req.query.sortOrder) as 'asc' | 'desc',
      });
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }

  static async getTransactionById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await BillingService.getTransactionById(req.params.id as string);
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }

  // ── Failed Payments ────────────────────────────────────────────────────────

  static async getFailedPayments(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit } = paginate(req);
      const result = await BillingService.getFailedPayments({
        page, limit,
        search: qs(req.query.search),
        status: qs(req.query.status),
        startDate: req.query.startDate ? new Date(qs(req.query.startDate)!) : undefined,
        endDate: req.query.endDate ? new Date(qs(req.query.endDate)!) : undefined,
      });
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }

  // ── Pending Payments ───────────────────────────────────────────────────────

  static async getPendingPayments(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit } = paginate(req);
      const result = await BillingService.getPendingPayments({
        page, limit,
        search: qs(req.query.search),
        status: qs(req.query.status),
      });
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }

  // ── Invoices ───────────────────────────────────────────────────────────────

  static async getInvoices(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit } = paginate(req);
      const result = await BillingService.getInvoices({
        page, limit,
        search: qs(req.query.search),
        status: qs(req.query.status),
        tenantId: qs(req.query.tenantId),
        startDate: req.query.startDate ? new Date(qs(req.query.startDate)!) : undefined,
        endDate: req.query.endDate ? new Date(qs(req.query.endDate)!) : undefined,
        sortBy: qs(req.query.sortBy),
        sortOrder: qs(req.query.sortOrder) as 'asc' | 'desc',
      });
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }

  static async getInvoiceById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await BillingService.getInvoiceById(req.params.id as string);
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }

  // ── Refunds ────────────────────────────────────────────────────────────────

  static async getRefunds(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit } = paginate(req);
      const result = await BillingService.getRefunds({
        page, limit,
        search: qs(req.query.search),
        status: qs(req.query.status),
      });
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }

  // ── Payment Logs ───────────────────────────────────────────────────────────

  static async getPaymentLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit } = paginate(req);
      const result = await BillingService.getPaymentLogs({
        page, limit,
        search: qs(req.query.search),
        event: qs(req.query.event),
        tenantId: qs(req.query.tenantId),
        result: qs(req.query.result),
        startDate: req.query.startDate ? new Date(qs(req.query.startDate)!) : undefined,
        endDate: req.query.endDate ? new Date(qs(req.query.endDate)!) : undefined,
      });
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }

  // ── Razorpay Webhooks ──────────────────────────────────────────────────────

  static async getWebhooks(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit } = paginate(req);
      const result = await BillingService.getWebhooks({
        page, limit,
        search: qs(req.query.search),
        event: qs(req.query.event),
        processingStatus: qs(req.query.processingStatus),
      });
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }

  static async reprocessWebhook(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await BillingService.reprocessWebhook(req.params.id as string, req.user!.userId);
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }

  // ── Billing Settings ───────────────────────────────────────────────────────

  static async getBillingSettings(_req: Request, res: Response, next: NextFunction) {
    try {
      const result = await BillingService.getBillingSettings();
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }

  static async updateBillingSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await BillingService.updateBillingSettings(req.body, req.user!.userId);
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }

  // ── Dashboard Stats ────────────────────────────────────────────────────────

  static async getDashboardStats(_req: Request, res: Response, next: NextFunction) {
    try {
      const result = await BillingService.getDashboardStats();
      res.json({ success: true, data: result });
    } catch (e) { next(e); }
  }
}
