import crypto from 'crypto';
import { prisma } from '../../shared/database/prisma';
import { AppError } from '../../shared/utils/errors';
import { Prisma } from '@prisma/client';
import { env } from '../../shared/config/env';

// ─── Helpers ────────────────────────────────────────────────────────────────

function generateInvoiceNumber(prefix: string): string {
  const ts = Date.now().toString();
  const random = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${ts.slice(-6)}-${random}`;
}

function toNumber(value: any) {
  if (value == null) return 0;
  if (typeof value === 'number') return value;
  if (typeof value.toNumber === 'function') return value.toNumber();
  return Number(value) || 0;
}

function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function monthLabel(date: Date) {
  return date.toLocaleString('en-US', { month: 'short' });
}

async function logPaymentEvent(data: {
  tenantId?: string;
  event: string;
  paymentId?: string;
  userId?: string;
  ipAddress?: string;
  result?: string;
  details?: object;
}) {
  await prisma.paymentLog.create({
    data: {
      tenantId: data.tenantId ?? null,
      event: data.event,
      paymentId: data.paymentId ?? null,
      userId: data.userId ?? null,
      ipAddress: data.ipAddress ?? null,
      result: data.result ?? 'SUCCESS',
      details: (data.details ?? {}) as Prisma.InputJsonValue,
    },
  });
}

// ─── Billing Service ─────────────────────────────────────────────────────────

export class BillingService {

  // ── Plans ──────────────────────────────────────────────────────────────────

  static async ensureDefaultPlans() {
    const defaultPlans = [
      {
        name: 'Free Trial',
        slug: 'free',
        description: 'Perfect for exploring BuildFlow before choosing a subscription.',
        monthlyPrice: 0,
        yearlyPrice: 0,
        trialDays: 14,
        maxUsers: 5,
        maxStorageGb: 10,
        includedModules: ['CRM', 'Projects', 'Finance', 'Procurement', 'Inventory', 'Full ERP access'],
        isPopular: false,
        sortOrder: 1,
        status: 'ACTIVE',
      },
      {
        name: 'Starter',
        slug: 'starter',
        description: 'Perfect for small contractors and startups.',
        monthlyPrice: 9999,
        yearlyPrice: 99990,
        trialDays: 0,
        maxUsers: 20,
        maxStorageGb: 50,
        includedModules: ['CRM', 'Projects', 'Finance', 'HR', 'Inventory', 'Procurement', 'Site Operations'],
        isPopular: false,
        sortOrder: 2,
        status: 'ACTIVE',
      },
      {
        name: 'Professional',
        slug: 'professional',
        description: 'Our signature tier for mid-size building firms.',
        monthlyPrice: 24999,
        yearlyPrice: 249990,
        trialDays: 0,
        maxUsers: 100,
        maxStorageGb: 200,
        includedModules: ['CRM', 'Projects', 'Finance', 'HR', 'Inventory', 'Procurement', 'Site Operations', 'Planning', 'Documents'],
        isPopular: true,
        sortOrder: 3,
        status: 'ACTIVE',
      },
      {
        name: 'Enterprise',
        slug: 'enterprise',
        description: 'For large construction companies and organizations.',
        monthlyPrice: 49999,
        yearlyPrice: 499990,
        trialDays: 0,
        maxUsers: 999,
        maxStorageGb: 1000,
        includedModules: ['CRM', 'Projects', 'Finance', 'HR', 'Inventory', 'Procurement', 'Site Operations', 'Planning', 'Documents', 'AI Assistant'],
        isPopular: false,
        sortOrder: 4,
        status: 'ACTIVE',
      },
    ];

    for (const p of defaultPlans) {
      await prisma.subscriptionPlan.upsert({
        where: { slug: p.slug },
        update: {},
        create: p as any,
      }).catch(() => {});
    }
  }

  static async getPlans(filters: { page: number; limit: number; status?: string; search?: string }) {
    await this.ensureDefaultPlans();
    const skip = (filters.page - 1) * filters.limit;

    let statusCondition: any = { not: 'ARCHIVED' };
    if (filters.status === 'ALL') {
      statusCondition = undefined;
    } else if (filters.status) {
      statusCondition = filters.status;
    }

    const where: Prisma.SubscriptionPlanWhereInput = {
      ...(statusCondition !== undefined ? { status: statusCondition } : {}),
      ...(filters.search ? {
        OR: [
          { name: { contains: filters.search, mode: 'insensitive' } },
          { description: { contains: filters.search, mode: 'insensitive' } },
        ]
      } : {}),
    };

    const [data, total] = await Promise.all([
      prisma.subscriptionPlan.findMany({ where, skip, take: filters.limit, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }] }),
      prisma.subscriptionPlan.count({ where }),
    ]);

    // Attach subscriber count
    const planIds = data.map(p => p.id);
    const counts = await prisma.tenantSubscription.groupBy({
      by: ['planId'],
      where: { planId: { in: planIds }, status: { in: ['ACTIVE', 'GRACE_PERIOD'] } },
      _count: { planId: true },
    });
    const countMap = Object.fromEntries(counts.map(c => [c.planId, c._count.planId]));

    return {
      data: data.map(p => ({ ...p, subscriberCount: countMap[p.id] ?? 0 })),
      total,
      page: filters.page,
      limit: filters.limit,
    };
  }

  static async getPlanById(id: string) {
    const plan = await prisma.subscriptionPlan.findUnique({ where: { id } });
    if (!plan) throw AppError.notFound('Subscription plan');
    return plan;
  }

  static async createPlan(data: {
    name: string; slug: string; description?: string;
    monthlyPrice: number; yearlyPrice: number; trialDays?: number;
    maxUsers?: number; maxStorageGb?: number; includedModules?: string[];
    aiCredits?: number; supportLevel?: string; isPopular?: boolean; sortOrder?: number;
  }) {
    const existing = await prisma.subscriptionPlan.findFirst({ where: { OR: [{ name: data.name }, { slug: data.slug }] } });
    if (existing) throw AppError.conflict('Plan with this name or slug already exists');

    return prisma.subscriptionPlan.create({
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description,
        monthlyPrice: data.monthlyPrice,
        yearlyPrice: data.yearlyPrice,
        trialDays: data.trialDays ?? 14,
        maxUsers: data.maxUsers ?? 10,
        maxStorageGb: data.maxStorageGb ?? 10,
        includedModules: (data.includedModules ?? []) as Prisma.InputJsonValue,
        aiCredits: data.aiCredits ?? 0,
        supportLevel: data.supportLevel ?? 'EMAIL',
        isPopular: data.isPopular ?? false,
        sortOrder: data.sortOrder ?? 0,
      },
    });
  }

  static async updatePlan(id: string, data: Partial<{
    name: string; description: string; monthlyPrice: number; yearlyPrice: number;
    maxUsers: number; maxStorageGb: number; includedModules: string[];
    aiCredits: number; supportLevel: string; status: string; isPopular: boolean; sortOrder: number;
  }>) {
    await this.getPlanById(id);
    return prisma.subscriptionPlan.update({ where: { id }, data: data as any });
  }

  static async duplicatePlan(id: string) {
    const plan = await this.getPlanById(id);
    const newSlug = `${plan.slug}-copy-${Date.now()}`;
    return prisma.subscriptionPlan.create({
      data: {
        name: `${plan.name} (Copy)`,
        slug: newSlug,
        description: plan.description ?? undefined,
        monthlyPrice: plan.monthlyPrice,
        yearlyPrice: plan.yearlyPrice,
        trialDays: plan.trialDays,
        maxUsers: plan.maxUsers,
        maxStorageGb: plan.maxStorageGb,
        includedModules: plan.includedModules as Prisma.InputJsonValue,
        aiCredits: plan.aiCredits,
        supportLevel: plan.supportLevel,
        isPopular: false,
        sortOrder: plan.sortOrder,
        status: 'DISABLED',
      },
    });
  }

  static async deletePlan(id: string) {
    await this.getPlanById(id);
    const linkedSubscriptions = await prisma.tenantSubscription.count({ where: { planId: id } });
    if (linkedSubscriptions > 0) {
      throw AppError.badRequest(`Cannot delete plan with ${linkedSubscriptions} active or past subscription(s). Please archive it instead.`);
    }
    return prisma.subscriptionPlan.delete({ where: { id } });
  }

  // ── Active Subscriptions ───────────────────────────────────────────────────

  static async getActiveSubscriptions(filters: {
    page: number; limit: number; search?: string;
    status?: string; billingCycle?: string; planId?: string;
    sortBy?: string; sortOrder?: 'asc' | 'desc';
  }) {
    const skip = (filters.page - 1) * filters.limit;

    const tenantWhere: Prisma.TenantWhereInput = filters.search ? {
      OR: [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { slug: { contains: filters.search, mode: 'insensitive' } },
        { memberships: { some: { user: { OR: [
          { email: { contains: filters.search, mode: 'insensitive' } },
          { firstName: { contains: filters.search, mode: 'insensitive' } },
          { lastName: { contains: filters.search, mode: 'insensitive' } },
        ] } } } },
      ]
    } : {};

    const where: Prisma.TenantSubscriptionWhereInput = {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.billingCycle ? { billingCycle: filters.billingCycle } : {}),
      ...(filters.planId ? { planId: filters.planId } : {}),
      tenant: { deletedAt: null, ...tenantWhere },
    };

    const orderBy: any = filters.sortBy
      ? { [filters.sortBy]: filters.sortOrder ?? 'desc' }
      : { createdAt: 'desc' };

    const [data, total] = await Promise.all([
      prisma.tenantSubscription.findMany({
        where, skip, take: filters.limit, orderBy,
        include: {
          plan: true,
          tenant: {
            include: {
              memberships: {
                take: 1,
                orderBy: { createdAt: 'asc' },
                include: { user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true } } },
              },
            },
          },
        },
      }),
      prisma.tenantSubscription.count({ where }),
    ]);

    return { data, total, page: filters.page, limit: filters.limit };
  }

  static async getSubscriptionById(id: string) {
    const sub = await prisma.tenantSubscription.findUnique({
      where: { id },
      include: {
        plan: true,
        tenant: {
          include: {
            memberships: {
              take: 1,
              orderBy: { createdAt: 'asc' },
              include: { user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true } } },
            },
          },
        },
        transactions: { orderBy: { transactionDate: 'desc' }, take: 20 },
        invoices: { orderBy: { issuedAt: 'desc' }, take: 20 },
      },
    });
    if (!sub) throw AppError.notFound('Subscription');
    return sub;
  }

  static async changeSubscriptionPlan(id: string, planId: string, adminId: string) {
    const sub = await this.getSubscriptionById(id);
    await this.getPlanById(planId);

    const updated = await prisma.tenantSubscription.update({
      where: { id },
      data: { planId, updatedAt: new Date() },
    });

    await logPaymentEvent({
      tenantId: sub.tenantId,
      event: 'PLAN_CHANGED',
      userId: adminId,
      details: { from: sub.planId, to: planId },
    });

    return updated;
  }

  static async pauseSubscription(id: string, adminId: string) {
    const sub = await this.getSubscriptionById(id);
    if (sub.status !== 'ACTIVE') throw AppError.badRequest('Only active subscriptions can be paused');

    const updated = await prisma.tenantSubscription.update({
      where: { id },
      data: { status: 'PAUSED', pausedAt: new Date() },
    });

    await logPaymentEvent({ tenantId: sub.tenantId, event: 'SUBSCRIPTION_PAUSED', userId: adminId });
    return updated;
  }

  static async resumeSubscription(id: string, adminId: string) {
    const sub = await this.getSubscriptionById(id);
    if (sub.status !== 'PAUSED') throw AppError.badRequest('Only paused subscriptions can be resumed');

    const updated = await prisma.tenantSubscription.update({
      where: { id },
      data: { status: 'ACTIVE', resumedAt: new Date() },
    });

    await logPaymentEvent({ tenantId: sub.tenantId, event: 'SUBSCRIPTION_RESUMED', userId: adminId });
    return updated;
  }

  static async cancelSubscription(id: string, reason: string, adminId: string) {
    const sub = await this.getSubscriptionById(id);

    const updated = await prisma.tenantSubscription.update({
      where: { id },
      data: { status: 'CANCELLED', cancelledAt: new Date(), cancelReason: reason },
    });

    await logPaymentEvent({ tenantId: sub.tenantId, event: 'SUBSCRIPTION_CANCELLED', userId: adminId, details: { reason } });
    return updated;
  }

  static async extendSubscription(id: string, days: number, adminId: string) {
    const sub = await this.getSubscriptionById(id);
    const newEnd = new Date(sub.currentPeriodEnd);
    newEnd.setDate(newEnd.getDate() + days);

    const updated = await prisma.tenantSubscription.update({
      where: { id },
      data: { currentPeriodEnd: newEnd, renewalDate: newEnd },
    });

    await logPaymentEvent({ tenantId: sub.tenantId, event: 'SUBSCRIPTION_EXTENDED', userId: adminId, details: { days, newEnd } });
    return updated;
  }

  // ── Trial Companies ────────────────────────────────────────────────────────

  static async getTrialCompanies(filters: {
    page: number; limit: number; search?: string; status?: string;
  }) {
    const skip = (filters.page - 1) * filters.limit;
    const now = new Date();

    const where: Prisma.TenantWhereInput = {
      deletedAt: null,
      ...(filters.search ? {
        OR: [
          { name: { contains: filters.search, mode: 'insensitive' } },
          { memberships: { some: { user: { email: { contains: filters.search, mode: 'insensitive' } } } } },
        ]
      } : {}),
    };

    const [tenants, total] = await Promise.all([
      prisma.tenant.findMany({
        where, skip, take: filters.limit, orderBy: { createdAt: 'desc' },
        include: {
          memberships: {
            take: 1,
            orderBy: { createdAt: 'asc' },
            include: { user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true } } },
          },
          subscriptions: { where: { status: 'ACTIVE' }, take: 1 },
        },
      }),
      prisma.tenant.count({ where }),
    ]);

    const data = tenants.map(t => {
      const startDate = t.trialStartDate ?? t.createdAt;
      const endDate = t.trialEndDate ?? new Date(startDate.getTime() + 14 * 24 * 60 * 60 * 1000);
      const remainingMs = endDate.getTime() - now.getTime();
      const remainingDays = Math.max(0, Math.ceil(remainingMs / (1000 * 60 * 60 * 24)));

      let trialStatus = 'TRIAL_ACTIVE';
      if (t.trialConverted || t.subscriptions.length > 0) {
        trialStatus = 'CONVERTED_TO_PAID';
      } else if (endDate < now) {
        trialStatus = 'TRIAL_EXPIRED';
      } else if (remainingDays <= 3) {
        trialStatus = 'EXPIRING_SOON';
      }

      const owner = t.memberships[0]?.user;
      return {
        ...t,
        trialStartDate: startDate,
        trialEndDate: endDate,
        remainingDays,
        trialStatus,
        owner
      };
    });

    // Apply status filter after computation
    const filtered = filters.status ? data.filter(d => d.trialStatus === filters.status) : data;

    return { data: filtered, total: filters.status ? filtered.length : total, page: filters.page, limit: filters.limit };
  }

  static async extendTrial(tenantId: string, days: number, reason: string, adminId: string) {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw AppError.notFound('Company');

    const previousExpiry = tenant.trialEndDate ?? new Date();
    const newExpiry = new Date(previousExpiry);
    newExpiry.setDate(newExpiry.getDate() + days);

    const extensions = (tenant.trialExtensions as any[]) ?? [];
    extensions.push({
      adminId,
      extensionDate: new Date().toISOString(),
      days,
      reason,
      previousExpiry: previousExpiry.toISOString(),
      newExpiry: newExpiry.toISOString(),
    });

    await prisma.tenant.update({
      where: { id: tenantId },
      data: { trialEndDate: newExpiry, trialExtensions: extensions as Prisma.InputJsonValue },
    });

    await logPaymentEvent({
      tenantId,
      event: 'TRIAL_EXTENDED',
      userId: adminId,
      details: { days, previousExpiry, newExpiry, reason },
    });

    return { tenantId, newExpiry, days };
  }

  static async convertTrialToPaid(tenantId: string, planId: string, billingCycle: string, adminId: string) {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw AppError.notFound('Company');
    const plan = await this.getPlanById(planId);

    const now = new Date();
    const periodEnd = new Date(now);
    billingCycle === 'YEARLY' ? periodEnd.setFullYear(periodEnd.getFullYear() + 1) : periodEnd.setMonth(periodEnd.getMonth() + 1);

    const sub = await prisma.tenantSubscription.create({
      data: {
        tenantId,
        planId,
        billingCycle,
        status: 'ACTIVE',
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        renewalDate: periodEnd,
        nextInvoiceDate: periodEnd,
      },
    });

    await prisma.tenant.update({
      where: { id: tenantId },
      data: { trialConverted: true, activeSubscriptionId: sub.id, subscriptionTier: plan.slug },
    });

    await logPaymentEvent({ tenantId, event: 'TRIAL_CONVERTED', userId: adminId, details: { planId, billingCycle } });
    return sub;
  }

  // ── Payment Transactions ───────────────────────────────────────────────────

  static async getTransactions(filters: {
    page: number; limit: number; search?: string; status?: string;
    tenantId?: string; startDate?: Date; endDate?: Date;
    sortBy?: string; sortOrder?: 'asc' | 'desc';
  }) {
    const skip = (filters.page - 1) * filters.limit;
    const where: Prisma.PaymentTransactionWhereInput = {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.tenantId ? { tenantId: filters.tenantId } : {}),
      ...(filters.search ? {
        OR: [
          { customerEmail: { contains: filters.search, mode: 'insensitive' } },
          { customerName: { contains: filters.search, mode: 'insensitive' } },
          { razorpayPaymentId: { contains: filters.search, mode: 'insensitive' } },
          { razorpayOrderId: { contains: filters.search, mode: 'insensitive' } },
        ]
      } : {}),
      ...(filters.startDate || filters.endDate ? {
        transactionDate: {
          ...(filters.startDate ? { gte: filters.startDate } : {}),
          ...(filters.endDate ? { lte: filters.endDate } : {}),
        }
      } : {}),
    };

    const orderBy: any = filters.sortBy ? { [filters.sortBy]: filters.sortOrder ?? 'desc' } : { transactionDate: 'desc' };

    const [data, total] = await Promise.all([
      prisma.paymentTransaction.findMany({
        where, skip, take: filters.limit, orderBy,
        include: {
          plan: { select: { name: true, slug: true } },
          invoice: { select: { invoiceNumber: true, status: true } },
          tenant: { select: { name: true, slug: true } },
        },
      }),
      prisma.paymentTransaction.count({ where }),
    ]);

    return { data, total, page: filters.page, limit: filters.limit };
  }

  static async getTransactionById(id: string) {
    const txn = await prisma.paymentTransaction.findUnique({
      where: { id },
      include: {
        plan: true,
        invoice: true,
        refunds: true,
        logs: { orderBy: { createdAt: 'desc' } },
        tenant: { select: { name: true, slug: true } },
        subscription: { select: { id: true, status: true, billingCycle: true } },
      },
    });
    if (!txn) throw AppError.notFound('Payment transaction');
    return txn;
  }

  // ── Failed Payments ────────────────────────────────────────────────────────

  static async getFailedPayments(filters: {
    page: number; limit: number; search?: string; status?: string;
    startDate?: Date; endDate?: Date;
  }) {
    const skip = (filters.page - 1) * filters.limit;
    const where: Prisma.FailedPaymentWhereInput = {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.search ? {
        OR: [
          { customerEmail: { contains: filters.search, mode: 'insensitive' } },
          { customerName: { contains: filters.search, mode: 'insensitive' } },
          { razorpayPaymentId: { contains: filters.search, mode: 'insensitive' } },
        ]
      } : {}),
      ...(filters.startDate || filters.endDate ? {
        attemptDate: {
          ...(filters.startDate ? { gte: filters.startDate } : {}),
          ...(filters.endDate ? { lte: filters.endDate } : {}),
        }
      } : {}),
    };

    const [data, total] = await Promise.all([
      prisma.failedPayment.findMany({ where, skip, take: filters.limit, orderBy: { attemptDate: 'desc' } }),
      prisma.failedPayment.count({ where }),
    ]);

    return { data, total, page: filters.page, limit: filters.limit };
  }

  // ── Invoices ───────────────────────────────────────────────────────────────

  static async getInvoices(filters: {
    page: number; limit: number; search?: string; status?: string;
    tenantId?: string; startDate?: Date; endDate?: Date;
    sortBy?: string; sortOrder?: 'asc' | 'desc';
  }) {
    const skip = (filters.page - 1) * filters.limit;
    const where: Prisma.SubscriptionInvoiceWhereInput = {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.tenantId ? { tenantId: filters.tenantId } : {}),
      ...(filters.search ? {
        OR: [
          { invoiceNumber: { contains: filters.search, mode: 'insensitive' } },
          { customerEmail: { contains: filters.search, mode: 'insensitive' } },
          { customerName: { contains: filters.search, mode: 'insensitive' } },
          { planName: { contains: filters.search, mode: 'insensitive' } },
        ]
      } : {}),
      ...(filters.startDate || filters.endDate ? {
        issuedAt: {
          ...(filters.startDate ? { gte: filters.startDate } : {}),
          ...(filters.endDate ? { lte: filters.endDate } : {}),
        }
      } : {}),
    };

    const orderBy: any = filters.sortBy ? { [filters.sortBy]: filters.sortOrder ?? 'desc' } : { issuedAt: 'desc' };

    const [data, total] = await Promise.all([
      prisma.subscriptionInvoice.findMany({
        where, skip, take: filters.limit, orderBy,
        include: {
          transaction: { select: { razorpayPaymentId: true, paymentMethod: true } },
        },
      }),
      prisma.subscriptionInvoice.count({ where }),
    ]);

    return { data, total, page: filters.page, limit: filters.limit };
  }

  static async getInvoiceById(id: string) {
    const inv = await prisma.subscriptionInvoice.findUnique({
      where: { id },
      include: {
        transaction: true,
        subscription: { include: { plan: true } },
      },
    });
    if (!inv) throw AppError.notFound('Invoice');
    return inv;
  }

  // ── Refunds ────────────────────────────────────────────────────────────────

  static async getRefunds(filters: { page: number; limit: number; search?: string; status?: string }) {
    const skip = (filters.page - 1) * filters.limit;
    const where: Prisma.PaymentRefundWhereInput = {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.search ? {
        OR: [
          { customerEmail: { contains: filters.search, mode: 'insensitive' } },
          { refundId: { contains: filters.search, mode: 'insensitive' } },
        ]
      } : {}),
    };

    const [data, total] = await Promise.all([
      prisma.paymentRefund.findMany({
        where, skip, take: filters.limit, orderBy: { createdAt: 'desc' },
        include: { transaction: { select: { razorpayPaymentId: true, amount: true } } },
      }),
      prisma.paymentRefund.count({ where }),
    ]);

    return { data, total, page: filters.page, limit: filters.limit };
  }

  // ── Payment Logs ───────────────────────────────────────────────────────────

  static async getPaymentLogs(filters: {
    page: number; limit: number; search?: string; event?: string;
    tenantId?: string; result?: string; startDate?: Date; endDate?: Date;
  }) {
    const skip = (filters.page - 1) * filters.limit;
    const where: Prisma.PaymentLogWhereInput = {
      ...(filters.event ? { event: filters.event } : {}),
      ...(filters.tenantId ? { tenantId: filters.tenantId } : {}),
      ...(filters.result ? { result: filters.result } : {}),
      ...(filters.search ? {
        OR: [
          { paymentId: { contains: filters.search, mode: 'insensitive' } },
          { event: { contains: filters.search, mode: 'insensitive' } },
        ]
      } : {}),
      ...(filters.startDate || filters.endDate ? {
        createdAt: {
          ...(filters.startDate ? { gte: filters.startDate } : {}),
          ...(filters.endDate ? { lte: filters.endDate } : {}),
        }
      } : {}),
    };

    const [data, total] = await Promise.all([
      prisma.paymentLog.findMany({
        where, skip, take: filters.limit, orderBy: { createdAt: 'desc' },
        include: { tenant: { select: { name: true, slug: true } } },
      }),
      prisma.paymentLog.count({ where }),
    ]);

    return { data, total, page: filters.page, limit: filters.limit };
  }

  // ── Razorpay Webhooks ──────────────────────────────────────────────────────

  static async getWebhooks(filters: {
    page: number; limit: number; search?: string; event?: string; processingStatus?: string;
  }) {
    const skip = (filters.page - 1) * filters.limit;
    const where: Prisma.RazorpayWebhookWhereInput = {
      ...(filters.event ? { event: filters.event } : {}),
      ...(filters.processingStatus ? { processingStatus: filters.processingStatus } : {}),
      ...(filters.search ? {
        OR: [
          { paymentId: { contains: filters.search, mode: 'insensitive' } },
          { orderId: { contains: filters.search, mode: 'insensitive' } },
          { razorpayEventId: { contains: filters.search, mode: 'insensitive' } },
        ]
      } : {}),
    };

    const [data, total] = await Promise.all([
      prisma.razorpayWebhook.findMany({ where, skip, take: filters.limit, orderBy: { receivedAt: 'desc' } }),
      prisma.razorpayWebhook.count({ where }),
    ]);

    return { data, total, page: filters.page, limit: filters.limit };
  }

  static async reprocessWebhook(id: string, adminId: string) {
    const wh = await prisma.razorpayWebhook.findUnique({ where: { id } });
    if (!wh) throw AppError.notFound('Webhook');
    if (wh.processingStatus === 'PROCESSED') throw AppError.badRequest('Webhook already successfully processed');

    await prisma.razorpayWebhook.update({
      where: { id },
      data: { processingStatus: 'PENDING', retryCount: { increment: 1 }, processedAt: null, processingError: null },
    });

    await logPaymentEvent({ event: 'WEBHOOK_REPROCESS_REQUESTED', userId: adminId, details: { webhookId: id, event: wh.event } });
    return { message: 'Webhook queued for reprocessing' };
  }

  // ── Billing Settings ───────────────────────────────────────────────────────

  static async getBillingSettings() {
    let settings = await prisma.billingSetting.findFirst();
    if (!settings) {
      // Auto-initialize singleton
      settings = await prisma.billingSetting.create({ data: {} });
    }
    // Mask secrets
    return {
      ...settings,
      razorpayKeyId: settings.razorpayKeyId ? settings.razorpayKeyId.slice(0, 8) + '••••••••' : '',
      razorpayKeySecret: settings.razorpayKeySecret ? '••••••••••••••••••••' : '',
    };
  }

  static async updateBillingSettings(data: Partial<{
    trialDurationDays: number; gracePeriodDays: number; autoLockOnExpiry: boolean;
    invoicePrefix: string; currency: string; gstPercentage: number;
    companyName: string; companyAddress: string; companyGstin: string;
    invoiceFooter: string; reminderDaysBefore: number[]; razorpayKeyId: string;
    razorpayKeySecret: string; autoRenewal: boolean; supportEmail: string;
  }>, adminId: string) {
    let settings = await prisma.billingSetting.findFirst();

    if (!settings) {
      settings = await prisma.billingSetting.create({ data: {} });
    }

    const updateData: any = { ...data, updatedBy: adminId };
    if (data.reminderDaysBefore) updateData.reminderDaysBefore = data.reminderDaysBefore;

    // Only update secret if provided (non-empty)
    if (!data.razorpayKeyId) delete updateData.razorpayKeyId;
    if (!data.razorpayKeySecret) delete updateData.razorpayKeySecret;

    const updated = await prisma.billingSetting.update({
      where: { id: settings.id },
      data: updateData,
    });

    await logPaymentEvent({
      event: 'BILLING_SETTINGS_UPDATED',
      userId: adminId,
      details: { fields: Object.keys(data) },
    });

    return { ...updated, razorpayKeyId: updated.razorpayKeyId ? updated.razorpayKeyId.slice(0, 8) + '••••••••' : '', razorpayKeySecret: updated.razorpayKeySecret ? '••••••••••••••••••••' : '' };
  }

  // ── Pending Payments ───────────────────────────────────────────────────────

  static async getPendingPayments(filters: { page: number; limit: number; search?: string; status?: string }) {
    const skip = (filters.page - 1) * filters.limit;
    const status = filters.status || 'PENDING';
    const where: Prisma.SubscriptionPaymentWhereInput = {
      status,
      ...(filters.search ? {
        OR: [
          { email: { contains: filters.search, mode: 'insensitive' } },
          { fullName: { contains: filters.search, mode: 'insensitive' } },
          { companyName: { contains: filters.search, mode: 'insensitive' } },
          { razorpayOrderId: { contains: filters.search, mode: 'insensitive' } },
        ]
      } : {}),
    };

    const [data, total] = await Promise.all([
      prisma.subscriptionPayment.findMany({
        where, skip, take: filters.limit, orderBy: { createdAt: 'desc' },
      }),
      prisma.subscriptionPayment.count({ where }),
    ]);

    const planSlugs = Array.from(new Set(data.map((payment) => payment.planId).filter(Boolean)));
    const plans = await prisma.subscriptionPlan.findMany({
      where: { slug: { in: planSlugs } },
      select: { slug: true, name: true },
    });
    const planBySlug = new Map(plans.map((plan) => [plan.slug, plan]));

    return {
      data: data.map((payment) => ({
        id: payment.id,
        razorpayOrderId: payment.razorpayOrderId,
        customerName: payment.fullName,
        customerEmail: payment.email,
        customerPhone: payment.phone,
        billingCycle: 'MONTHLY',
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        createdAt: payment.createdAt,
        plan: planBySlug.get(payment.planId) || { name: payment.planName },
        tenant: { name: payment.companyName, slug: payment.companyName.toLowerCase().replace(/[^a-z0-9]+/g, '-') },
      })),
      total,
      page: filters.page,
      limit: filters.limit,
    };
  }

  // ── Dashboard Stats ────────────────────────────────────────────────────────

  static async getDashboardStats() {
    const now = new Date();
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const trendStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [
      tenantCounts,
      activeSubscriptions,
      activeSubscriptionRows,
      trialCompanies,
      expiredTrials,
      totalRevenue,
      monthlyRevenue,
      failedPayments,
      pendingPayments,
      pendingActivations,
      paidInvoices,
      successfulPayments,
      subscriptionPaymentsTotal,
      subscriptionPaymentsProvisioned,
      recentRevenueTransactions,
    ] = await Promise.all([
      prisma.tenant.groupBy({
        by: ['isActive'],
        where: { deletedAt: null },
        _count: { _all: true },
      }),
      prisma.tenantSubscription.count({ where: { status: 'ACTIVE' } }),
      prisma.tenantSubscription.findMany({
        where: { status: 'ACTIVE', tenant: { deletedAt: null } },
        include: { plan: { select: { id: true, name: true, slug: true, monthlyPrice: true, yearlyPrice: true } } },
      }),
      prisma.tenant.count({
        where: {
          trialConverted: false,
          deletedAt: null,
          subscriptions: { none: {} },
          OR: [
            { trialEndDate: { gt: now } },
            { trialEndDate: null, createdAt: { gte: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000) } },
          ],
        },
      }),
      prisma.tenant.count({
        where: {
          trialConverted: false,
          deletedAt: null,
          subscriptions: { none: {} },
          trialEndDate: { lt: now },
        },
      }),
      prisma.paymentTransaction.aggregate({ where: { status: 'SUCCESS' }, _sum: { amount: true } }),
      prisma.paymentTransaction.aggregate({ where: { status: 'SUCCESS', transactionDate: { gte: firstOfMonth } }, _sum: { amount: true } }),
      prisma.failedPayment.count({ where: { status: 'FAILED' } }),
      prisma.subscriptionPayment.count({ where: { status: 'PENDING' } }),
      prisma.subscriptionPayment.count({ where: { status: 'PENDING' } }),
      prisma.subscriptionInvoice.count({ where: { status: 'PAID' } }),
      prisma.paymentTransaction.count({ where: { status: 'SUCCESS' } }),
      prisma.subscriptionPayment.count(),
      prisma.subscriptionPayment.count({ where: { status: 'PROVISIONED' } }),
      prisma.paymentTransaction.findMany({
        where: { status: 'SUCCESS', transactionDate: { gte: trendStart } },
        select: { amount: true, transactionDate: true },
        orderBy: { transactionDate: 'asc' },
      }),
    ]);

    const activeCompanies = tenantCounts.find((item) => item.isActive)?._count._all ?? 0;
    const suspendedCompanies = tenantCounts.find((item) => !item.isActive)?._count._all ?? 0;
    const totalCompanies = activeCompanies + suspendedCompanies;

    const mrr = activeSubscriptionRows.reduce((sum, subscription) => {
      const monthlyPrice = toNumber(subscription.plan.monthlyPrice);
      const yearlyPrice = toNumber(subscription.plan.yearlyPrice);
      const normalized = subscription.billingCycle === 'YEARLY' ? yearlyPrice / 12 : monthlyPrice;
      return sum + normalized;
    }, 0);

    const distributionMap = new Map<string, { name: string; slug: string; value: number }>();
    for (const subscription of activeSubscriptionRows) {
      const key = subscription.plan.slug || subscription.plan.id;
      const existing = distributionMap.get(key) || { name: subscription.plan.name, slug: subscription.plan.slug, value: 0 };
      existing.value += 1;
      distributionMap.set(key, existing);
    }

    const revenueByMonth = new Map<string, number>();
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      revenueByMonth.set(monthKey(date), 0);
    }
    for (const txn of recentRevenueTransactions) {
      const key = monthKey(txn.transactionDate);
      revenueByMonth.set(key, (revenueByMonth.get(key) || 0) + toNumber(txn.amount));
    }
    const revenueTrends = Array.from(revenueByMonth.entries()).map(([key, revenue]) => {
      const [year, month] = key.split('-').map(Number);
      return {
        month: monthLabel(new Date(year, month - 1, 1)),
        revenue,
      };
    });

    return {
      activeSubscriptions,
      activeCompanies,
      suspendedCompanies,
      totalCompanies,
      trialCompanies,
      expiredTrials,
      totalRevenue: toNumber(totalRevenue._sum.amount),
      monthlyRevenue: toNumber(monthlyRevenue._sum.amount),
      mrr,
      arr: mrr * 12,
      failedPayments,
      pendingPayments,
      pendingActivations,
      paidInvoices,
      successfulPayments,
      subscriptionPaymentsTotal,
      subscriptionPaymentsProvisioned,
      checkoutConversionRate: subscriptionPaymentsTotal > 0 ? Math.round((subscriptionPaymentsProvisioned / subscriptionPaymentsTotal) * 100) : 0,
      revenueTrends,
      subscriptionDistribution: Array.from(distributionMap.values()),
    };
  }
}
