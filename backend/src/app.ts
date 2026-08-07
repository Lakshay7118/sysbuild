import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env } from './shared/config/env';
import { logger } from './shared/utils/logger';
import { errorHandler, notFoundHandler } from './shared/middlewares/error.middleware';
import {
  authenticate,
  resolveTenant,
  verifyTenantMembership,
  requireModuleEntitlement,
  requireSuperAdmin,
} from './shared/middlewares';

// Domain module routes
import { authRoutes } from './modules/auth/auth.routes';
import { crmRoutes } from './modules/crm/crm.routes';
import { salesRoutes } from './modules/sales/sales.routes';
import { projectsRoutes } from './modules/projects/projects.routes';
import { hrRoutes } from './modules/hr/hr.routes';
import { financeRoutes } from './modules/finance/finance.routes';
import { inventoryRoutes } from './modules/inventory/inventory.routes';
import { procurementRoutes } from './modules/procurement/procurement.routes';
import { siteOperationsRoutes } from './modules/site-operations/site-operations.routes';
import { planningRoutes } from './modules/planning/planning.routes';
import { resourcesRoutes } from './modules/resources/resources.routes';
import { documentsRoutes } from './modules/documents/documents.routes';
import { adminRoutes } from './modules/admin/admin.routes';
import { AdminController } from './modules/admin/admin.controller';
import { notificationsRoutes } from './modules/notifications/notifications.routes';
import { publicEnquiryRouter, adminEnquiryRouter } from './modules/enquiry/enquiry.routes';
import { publicSignupRouter, adminSignupRouter } from './modules/signup/signup.routes';
import { publicDemoRouter, adminDemoRouter } from './modules/demo-schedule/demo-schedule.routes';
import { publicSubscriptionRouter } from './modules/subscription/subscription.routes';
import { publicWebsiteRouter, adminWebsiteRouter } from './modules/website-builder/website-builder.routes';
import { billingRouter } from './modules/billing/billing.routes';
import { webhookRouter } from './modules/billing/webhook.routes';
import { settingsRoutes } from './modules/settings/settings.routes';

const app = express();

// ─── CORS ────────────────────────────────────────────────────────────────────
const rawOrigins = [
  ...(env.CORS_ORIGIN || '').split(','),
  env.FRONTEND_URL,
  env.LANDING_PAGE_URL,
];

const allowedOrigins = Array.from(
  new Set(
    rawOrigins
      .map((s) => s.trim().replace(/^["']|["']$/g, '').replace(/\/+$/, ''))
      .filter(Boolean)
  )
);

const corsOptions: cors.CorsOptions = {
  origin: (requestOrigin, callback) => {
    if (!requestOrigin) return callback(null, true);

    const cleanOrigin = requestOrigin.trim().replace(/\/+$/, '');

    const isAllowed =
      allowedOrigins.includes('*') ||
      allowedOrigins.includes(cleanOrigin) ||
      env.NODE_ENV === 'development' ||
      cleanOrigin.startsWith('http://localhost:') ||
      cleanOrigin.startsWith('http://127.0.0.1:');

    if (isAllowed) {
      return callback(null, true);
    }

    logger.warn({ origin: requestOrigin, allowedOrigins }, 'CORS request blocked');
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'x-tenant-id',
    'x-org-id',
    'x-request-id',
    'x-forwarded-for',
    'user-agent',
    'idempotency-key',
    'accept',
    'origin',
  ],
  exposedHeaders: ['x-request-id'],
  optionsSuccessStatus: 200,
};

app.use(cors(corsOptions));

// ─── Security Headers ───────────────────────────────────────────────────────
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// ─── Body Parsing ────────────────────────────────────────────────────────────
// Raw body for Razorpay webhook (must come before json middleware)
app.use('/api/v1/webhooks/razorpay', express.raw({ type: 'application/json' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// ─── Rate Limiting ───────────────────────────────────────────────────────────
const generalLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'TOO_MANY_REQUESTS', message: 'Too many requests, please try again later' },
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'TOO_MANY_REQUESTS', message: 'Too many authentication attempts, please try again later' },
  },
});

app.use('/api/v1', generalLimiter);
app.use('/api/v1/auth', authLimiter);

// ─── Request Logger ──────────────────────────────────────────────────────────
app.use((req, _res, next) => {
  logger.info({ method: req.method, url: req.url, ip: req.ip }, 'Incoming request');
  next();
});

// ─── Health Check ────────────────────────────────────────────────────────────
app.get('/api/v1/health', (_req, res) => {
  res.json({
    success: true,
    data: {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: '1.0.0',
    },
  });
});

// ─── Domain Module Routes ────────────────────────────────────────────────────
app.use('/api/v1/public/enquiries', publicEnquiryRouter);
app.use('/api/v1/enquiries', adminEnquiryRouter);
app.use('/api/v1/public/signups', publicSignupRouter);
app.use('/api/v1/super-admin/signups', adminSignupRouter);
app.use('/api/v1/public/demos', publicDemoRouter);
app.use('/api/v1/super-admin/demos', adminDemoRouter);
app.use('/api/v1/public/subscriptions', publicSubscriptionRouter);
app.use('/api/v1/public/website-pages', publicWebsiteRouter);
app.use('/api/v1/super-admin/website-pages', adminWebsiteRouter);

// Billing & Subscription (Super Admin)
app.use('/api/v1/super-admin/billing', billingRouter);

// Razorpay Webhook (Public – signature-verified internally)
app.use('/api/v1/webhooks', webhookRouter);

// Super Admin Tenant Management Routes
app.get('/api/v1/super-admin/tenants', authenticate, requireSuperAdmin, AdminController.getTenants);
app.patch('/api/v1/super-admin/tenants', authenticate, requireSuperAdmin, AdminController.toggleTenantStatus);
app.get('/api/v1/super-admin/tenant-settings/requests', authenticate, requireSuperAdmin, AdminController.getCompanyProfileChangeRequests);
app.patch('/api/v1/super-admin/tenant-settings/:id/approve', authenticate, requireSuperAdmin, AdminController.approveCompanyProfileChange);
app.patch('/api/v1/super-admin/tenant-settings/:id/reject', authenticate, requireSuperAdmin, AdminController.rejectCompanyProfileChange);

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/settings', settingsRoutes);
const protectModule = (moduleSlug: string) => [
  authenticate,
  resolveTenant,
  verifyTenantMembership,
  requireModuleEntitlement(moduleSlug),
];

app.use('/api/v1/crm', ...protectModule('crm'), crmRoutes);
app.use('/api/v1/sales', ...protectModule('crm'), salesRoutes);
app.use('/api/v1/projects', ...protectModule('projects'), projectsRoutes);
app.use('/api/v1/hr', ...protectModule('hr'), hrRoutes);
app.use('/api/v1/finance', ...protectModule('finance'), financeRoutes);
app.use('/api/v1/inventory', ...protectModule('inventory'), inventoryRoutes);
app.use('/api/v1/procurement', ...protectModule('procurement'), procurementRoutes);
app.use('/api/v1/site-operations', ...protectModule('site-operations'), siteOperationsRoutes);
app.use('/api/v1/planning', ...protectModule('planning'), planningRoutes);
app.use('/api/v1/resources', ...protectModule('resources'), resourcesRoutes);
app.use('/api/v1/documents', ...protectModule('documents'), documentsRoutes);
app.use('/api/v1/admin', ...protectModule('administration'), adminRoutes);
app.use('/api/v1/notifications', ...protectModule('notifications'), notificationsRoutes);

// ─── 404 & Error Handler ────────────────────────────────────────────────────
app.use(notFoundHandler);
app.use(errorHandler);

export { app };
