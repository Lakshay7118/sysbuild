import crypto from 'crypto';
import nodemailer from 'nodemailer';
import Razorpay from 'razorpay';
import { prisma } from '../../shared/database/prisma';
import { hashPassword, AppError, generateRandomToken } from '../../shared/utils';
import { env } from '../../shared/config/env';
import { CreateSubscriptionOrderInput, VerifySubscriptionPaymentInput } from './subscription.schema';
import { PdfInvoiceService } from './pdf-invoice.service';
import {
  assertPublicRegistrationUnique,
  normalizeRegistrationCompany,
  normalizeRegistrationEmail,
} from '../public-registration/registration-duplicates';

import { BillingService } from '../billing/billing.service';

// Lazily initialise Razorpay instance with real credentials
const razorpay = new Razorpay({
  key_id: env.RAZORPAY_KEY_ID,
  key_secret: env.RAZORPAY_KEY_SECRET,
});

export class SubscriptionService {
  /**
   * Fetch active subscription plans for landing page
   */
  async getPublicPlans() {
    await BillingService.ensureDefaultPlans();
    return prisma.subscriptionPlan.findMany({
      where: { status: 'ACTIVE' },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }
  /**
   * Create Razorpay Subscription Order & Save Pending Payment Record
   */
  async createSubscriptionOrder(data: CreateSubscriptionOrderInput) {
    const { fullName, companyName, email, phone, planId, amount } = data;
    const normalizedEmail = normalizeRegistrationEmail(email);
    const normalizedCompanyName = normalizeRegistrationCompany(companyName);

    await assertPublicRegistrationUnique({
      email: normalizedEmail,
      phone,
      companyName: normalizedCompanyName,
    });

    await BillingService.ensureDefaultPlans();

    const plan = await prisma.subscriptionPlan.findFirst({
      where: {
        status: 'ACTIVE',
        OR: [{ id: planId }, { slug: planId }],
      },
    });

    if (!plan) {
      throw AppError.badRequest('Selected subscription plan is not available.');
    }

    const planAmount = Number(plan.monthlyPrice);
    if (!Number.isFinite(planAmount) || planAmount <= 0) {
      throw AppError.badRequest('Selected subscription plan cannot be purchased directly.');
    }

    if (Math.abs(Number(amount) - planAmount) > 0.01) {
      throw AppError.badRequest('Plan price changed. Refresh the pricing page and try again.');
    }

    // Idempotency Key generated per email & plan & timestamp window
    const idempotencyKey = `idemp_${crypto.createHash('md5').update(`${normalizedEmail}_${plan.slug}_${planAmount}`).digest('hex')}`;

    // Check if an active pending or provisioned order exists for this idempotency key
    const existingOrder = await prisma.subscriptionPayment.findUnique({
      where: { idempotencyKey },
    });

    if (existingOrder && existingOrder.status === 'PROVISIONED') {
      return {
        alreadyProvisioned: true,
        orderId: existingOrder.razorpayOrderId,
        status: existingOrder.status,
      };
    }

    if (existingOrder && existingOrder.status === 'PENDING') {
      return {
        orderId: existingOrder.razorpayOrderId,
        amount: existingOrder.amount,
        currency: existingOrder.currency,
        keyId: env.RAZORPAY_KEY_ID,
        idempotencyKey: existingOrder.idempotencyKey,
      };
    }

    // Create real Razorpay order via Razorpay API
    const razorpayOrder = await razorpay.orders.create({
      amount: planAmount * 100, // Razorpay expects paise (₹1 = 100 paise)
      currency: 'INR',
      receipt: `receipt_${Date.now()}`,
      notes: {
        planId: plan.slug,
        planName: plan.name,
        companyName: normalizedCompanyName,
        email: normalizedEmail,
      },
    });
    const razorpayOrderId = razorpayOrder.id;

    const payment = await prisma.subscriptionPayment.create({
      data: {
        razorpayOrderId,
        email: normalizedEmail,
        fullName,
        companyName: normalizedCompanyName,
        phone: phone || null,
        planId: plan.slug,
        planName: plan.name,
        amount: planAmount,
        currency: 'INR',
        status: 'PENDING',
        idempotencyKey,
      },
    });

    // Also record in unified PaymentTransaction for super-admin monitoring
    await prisma.paymentTransaction.upsert({
      where: { idempotencyKey },
      update: { razorpayOrderId, planId: plan.id, amount: planAmount, status: 'PENDING' },
      create: {
        tenantId: 'buildflow-infra',
        planId: plan.id,
        razorpayOrderId,
        customerName: fullName,
        customerEmail: normalizedEmail,
        customerPhone: phone || null,
        billingCycle: 'MONTHLY',
        amount: planAmount,
        currency: 'INR',
        status: 'PENDING',
        idempotencyKey,
      },
    }).catch(() => {});

    return {
      orderId: payment.razorpayOrderId,
      amount: payment.amount,
      currency: payment.currency,
      keyId: env.RAZORPAY_KEY_ID,
      idempotencyKey: payment.idempotencyKey,
    };
  }

  /**
   * Secure Razorpay Payment Signature Verification & Inner Auto-Provisioning Service
   */
  async verifyPaymentAndProvision(input: VerifySubscriptionPaymentInput) {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature, idempotencyKey } = input;

    // 1. Fetch payment record
    const payment = await prisma.subscriptionPayment.findFirst({
      where: {
        OR: [{ razorpayOrderId }, { idempotencyKey }],
      },
    });

    if (!payment) {
      throw AppError.notFound('Subscription payment record not found');
    }

    // 2. IDEMPOTENCY CHECK: If already provisioned, return instantly without duplicate provisioning
    if (payment.status === 'PROVISIONED') {
      const tenant = payment.tenantId ? await prisma.tenant.findUnique({ where: { id: payment.tenantId } }) : null;
      return {
        success: true,
        alreadyProvisioned: true,
        message: 'Payment verified and ERP account is already active.',
        workspaceUrl: tenant ? `${env.FRONTEND_URL}/${tenant.slug}` : `${env.FRONTEND_URL}/admin`,
      };
    }

    await assertPublicRegistrationUnique(
      {
        email: payment.email,
        phone: payment.phone,
        companyName: payment.companyName,
      },
      { allowSubscriptionPaymentId: payment.id }
    );

    // 3. HMAC-SHA256 Payment Signature Verification
    // Always verify signature — this is the secure Razorpay standard
    const generatedSignature = crypto
      .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    if (generatedSignature !== razorpaySignature) {
      await prisma.subscriptionPayment.update({
        where: { id: payment.id },
        data: { status: 'FAILED', razorpayPaymentId, razorpaySignature },
      });
      throw AppError.badRequest('Razorpay payment signature verification failed. Tampered payload detected.');
    }

    // 4. AUTO-PROVISIONING INNER SERVICE

    // A. Generate Unique Tenant Slug
    let baseSlug = payment.companyName.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!baseSlug) baseSlug = 'buildco';

    let slug = baseSlug;
    let counter = 1;
    while (await prisma.tenant.findUnique({ where: { slug } })) {
      slug = `${baseSlug}${counter}`;
      counter++;
    }

    // B. Create Tenant in PostgreSQL
    const tenant = await prisma.tenant.create({
      data: {
        name: payment.companyName,
        slug,
        subscriptionTier: payment.planId.toUpperCase(),
        isActive: true,
      },
    });

    // C. Create Default System Roles for Tenant
    const rolesToCreate = [
      { name: 'Company Owner', slug: 'company-owner', permissions: ['*'] },
      { name: 'Company Admin', slug: 'company-admin', permissions: ['*'] },
      { name: 'Project Manager', slug: 'project-manager', permissions: ['PROJECTS_*', 'SITE_OPS_*'] },
      { name: 'Site Engineer', slug: 'site-engineer', permissions: ['SITE_OPS_*'] },
      { name: 'Finance Manager', slug: 'finance-manager', permissions: ['FINANCE_*', 'SALES_*'] },
    ];

    let ownerRoleId: string | null = null;
    for (const r of rolesToCreate) {
      const createdRole = await prisma.role.create({
        data: {
          tenantId: tenant.id,
          name: r.name,
          slug: r.slug,
          isSystem: true,
          permissions: JSON.stringify(r.permissions),
        },
      });
      if (r.slug === 'company-owner') {
        ownerRoleId = createdRole.id;
      }
    }

    // D. Create User Account (or link existing)
    const rawPassword = `BuildFlow#${Math.floor(1000 + Math.random() * 9000)}`;
    const passwordHash = await hashPassword(rawPassword);

    let user = await prisma.user.findUnique({ where: { email: payment.email } });
    if (!user) {
      const nameParts = payment.fullName.split(' ');
      const firstName = nameParts[0] || payment.fullName;
      const lastName = nameParts.slice(1).join(' ') || '';

      user = await prisma.user.create({
        data: {
          email: payment.email,
          passwordHash,
          firstName,
          lastName,
          phone: payment.phone || null,
          isEmailVerified: true,
          status: 'active',
        },
      });
    }

    // E. Link User Membership
    if (ownerRoleId) {
      const existingMembership = await prisma.tenantUser.findUnique({
        where: {
          tenantId_userId: {
            tenantId: tenant.id,
            userId: user.id,
          },
        },
      });

      if (!existingMembership) {
        await prisma.tenantUser.create({
          data: {
            tenantId: tenant.id,
            userId: user.id,
            roleId: ownerRoleId,
            status: 'active',
            joinedAt: new Date(),
          },
        });
      }
    }

    // F. Generate PDF Tax Invoice
    const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;
    const formattedDate = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const pdfBuffer = await PdfInvoiceService.generateInvoicePdf({
      invoiceNumber,
      date: formattedDate,
      customerName: payment.fullName,
      companyName: payment.companyName,
      customerEmail: payment.email,
      customerPhone: payment.phone || undefined,
      planName: payment.planName,
      amount: payment.amount,
      currency: payment.currency,
      razorpayOrderId,
      razorpayPaymentId,
    });

    // G. Send Automatic Email with PDF Invoice & Credentials
    const workspaceUrl = `${env.FRONTEND_URL}/${tenant.slug}`;
    await this.sendWelcomeEmailWithInvoice({
      email: payment.email,
      fullName: payment.fullName,
      companyName: payment.companyName,
      password: rawPassword,
      workspaceUrl,
      invoiceNumber,
      pdfBuffer,
    });

    // H. Update Payment Record & Create Active Subscription & Invoice
    await prisma.subscriptionPayment.update({
      where: { id: payment.id },
      data: {
        status: 'PROVISIONED',
        razorpayPaymentId,
        razorpaySignature,
        tenantId: tenant.id,
        userId: user.id,
      },
    });

    // Create or find matching SubscriptionPlan catalog entry
    let plan = await prisma.subscriptionPlan.findFirst({
      where: { OR: [{ slug: payment.planId.toLowerCase() }, { name: { contains: payment.planName, mode: 'insensitive' } }] }
    });
    if (!plan) {
      plan = await prisma.subscriptionPlan.create({
        data: {
          name: payment.planName,
          slug: payment.planId.toLowerCase(),
          monthlyPrice: payment.amount,
          yearlyPrice: payment.amount * 10,
          trialDays: 14,
          maxUsers: 25,
          maxStorageGb: 50,
          status: 'ACTIVE',
        }
      });
    }

    const now = new Date();
    const periodEnd = new Date(now);
    periodEnd.setFullYear(periodEnd.getFullYear() + 1);

    // Create Active TenantSubscription
    const tenantSub = await prisma.tenantSubscription.create({
      data: {
        tenantId: tenant.id,
        planId: plan.id,
        billingCycle: 'YEARLY',
        status: 'ACTIVE',
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        renewalDate: periodEnd,
        lastPaymentDate: now,
        nextInvoiceDate: periodEnd,
        autoRenew: true,
      }
    });

    // Update Tenant with active subscription and mark trial converted
    await prisma.tenant.update({
      where: { id: tenant.id },
      data: {
        activeSubscriptionId: tenantSub.id,
        trialConverted: true,
        subscriptionTier: plan.slug,
      }
    });

    // Create / Update PaymentTransaction
    const txn = await prisma.paymentTransaction.upsert({
      where: { idempotencyKey: payment.idempotencyKey },
      update: {
        tenantId: tenant.id,
        subscriptionId: tenantSub.id,
        planId: plan.id,
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
        status: 'SUCCESS',
        webhookVerified: true,
      },
      create: {
        tenantId: tenant.id,
        subscriptionId: tenantSub.id,
        planId: plan.id,
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
        customerName: payment.fullName,
        customerEmail: payment.email,
        customerPhone: payment.phone || null,
        billingCycle: 'YEARLY',
        amount: payment.amount,
        currency: 'INR',
        status: 'SUCCESS',
        webhookVerified: true,
        idempotencyKey: payment.idempotencyKey,
      }
    });

    // Create SubscriptionInvoice
    const gstAmount = parseFloat((payment.amount * 0.18).toFixed(2));
    const totalAmount = parseFloat((payment.amount + gstAmount).toFixed(2));
    await prisma.subscriptionInvoice.create({
      data: {
        invoiceNumber,
        tenantId: tenant.id,
        subscriptionId: tenantSub.id,
        transactionId: txn.id,
        customerName: payment.fullName,
        customerEmail: payment.email,
        planName: payment.planName,
        billingCycle: 'YEARLY',
        subtotal: payment.amount,
        gstRate: 18,
        gstAmount,
        totalAmount,
        currency: 'INR',
        status: 'PAID',
        paidAt: now,
      }
    });

    // Create PaymentLog
    await prisma.paymentLog.create({
      data: {
        tenantId: tenant.id,
        event: 'PAYMENT_SUCCESS',
        paymentId: razorpayPaymentId,
        result: 'SUCCESS',
        details: { invoiceNumber, razorpayOrderId, amount: payment.amount }
      }
    });

    return {
      success: true,
      alreadyProvisioned: false,
      message: 'Subscription payment confirmed & ERP workspace provisioned successfully!',
      workspaceUrl,
      companyName: tenant.name,
      adminEmail: payment.email,
      adminPassword: rawPassword,
      invoiceNumber,
    };
  }

  /**
   * Helper to send Welcome Email with PDF Tax Invoice attachment
   */
  private async sendWelcomeEmailWithInvoice(params: {
    email: string;
    fullName: string;
    companyName: string;
    password: string;
    workspaceUrl: string;
    invoiceNumber: string;
    pdfBuffer: Buffer;
  }) {
    try {
      if (!env.SMTP_USER || !env.SMTP_PASS) {
        console.log(`[SMTP SIMULATION] Invoice & Credentials email for ${params.email} skipped (no SMTP credentials configured)`);
        return;
      }

      const transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        },
      });

      const htmlContent = `
        <div style="font-family: Arial, sans-serif; color: #1E293B; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #E2E8F0; rounded-radius: 12px;">
          <h2 style="color: #2563EB; font-size: 24px; margin-bottom: 8px;">Welcome to BuildFlow ERP! 🎉</h2>
          <p style="font-size: 14px; color: #475569; margin-bottom: 16px;">
            Dear <strong>${params.fullName}</strong>, thank you for subscribing to BuildFlow ERP for <strong>${params.companyName}</strong>. Your payment has been verified and your dedicated ERP workspace is ready.
          </p>

          <div style="background-color: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
            <h3 style="margin-top: 0; color: #0F172A; font-size: 15px;">🔑 Your ERP Administrator Credentials:</h3>
            <p style="margin: 4px 0; font-size: 13px;"><strong>Workspace URL:</strong> <a href="${params.workspaceUrl}" style="color: #2563EB; font-weight: bold;">${params.workspaceUrl}</a></p>
            <p style="margin: 4px 0; font-size: 13px;"><strong>Admin Email:</strong> <span style="font-family: monospace;">${params.email}</span></p>
            <p style="margin: 4px 0; font-size: 13px;"><strong>Temporary Password:</strong> <span style="font-family: monospace; background-color: #FEF08A; padding: 2px 6px; border-radius: 4px; font-weight: bold;">${params.password}</span></p>
          </div>

          <p style="font-size: 13px; color: #64748B;">
            📄 <strong>Tax Invoice Attached:</strong> Your official Tax Invoice <strong>#${params.invoiceNumber}</strong> is attached to this email as a PDF document.
          </p>

          <div style="margin-top: 24px; pt: 16px; border-top: 1px solid #E2E8F0; text-align: center; font-size: 12px; color: #94A3B8;">
            BuildFlow ERP Technologies • Enterprise Digital Construction Solutions
          </div>
        </div>
      `;

      await transporter.sendMail({
        from: env.SMTP_FROM,
        to: params.email,
        subject: `🎉 BuildFlow ERP Subscription Activated & Tax Invoice #${params.invoiceNumber}`,
        html: htmlContent,
        attachments: [
          {
            filename: `BuildFlow_Tax_Invoice_${params.invoiceNumber}.pdf`,
            content: params.pdfBuffer,
            contentType: 'application/pdf',
          },
        ],
      });

      console.log(`[SMTP SUCCESS] Sent welcome email & PDF Tax Invoice to ${params.email}`);
    } catch (err: any) {
      console.error(`[SMTP ERROR] Failed to send email to ${params.email}:`, err.message);
    }
  }
}
