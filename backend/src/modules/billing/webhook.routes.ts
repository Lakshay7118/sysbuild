import crypto from 'crypto';
import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../../shared/database/prisma';
import { env } from '../../shared/config/env';
import { logger } from '../../shared/utils/logger';
import { Prisma } from '@prisma/client';

export const webhookRouter = Router();

// ─── Razorpay Webhook Handler ─────────────────────────────────────────────────
// This must use express.raw body to verify the HMAC signature correctly.
// In app.ts, mount this BEFORE express.json() middleware, or use raw parser here.

webhookRouter.post('/razorpay', async (req: Request, res: Response, next: NextFunction) => {
  const signature = req.headers['x-razorpay-signature'] as string | undefined;
  const rawBody = req.body; // Will be Buffer if express.raw() is used

  // 1. Immediately acknowledge receipt to Razorpay (within 5 seconds)
  res.status(200).json({ received: true });

  try {
    const bodyStr = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : JSON.stringify(rawBody);
    const payload = typeof rawBody === 'object' && !Buffer.isBuffer(rawBody) ? rawBody : JSON.parse(bodyStr);

    const event: string = payload?.event ?? 'unknown';
    const razorpayEventId: string = payload?.payload?.payment?.entity?.id ?? `evt_${Date.now()}`;
    const paymentId: string | undefined = payload?.payload?.payment?.entity?.id;
    const orderId: string | undefined = payload?.payload?.payment?.entity?.order_id ?? payload?.payload?.order?.entity?.id;

    // 2. Idempotency: check if already processed
    const existing = await prisma.razorpayWebhook.findFirst({
      where: { razorpayEventId },
    });
    if (existing && existing.processingStatus === 'PROCESSED') {
      logger.info({ razorpayEventId }, 'Webhook already processed, skipping');
      return;
    }

    // 3. Verify HMAC signature
    let signatureValid = false;
    if (signature && env.RAZORPAY_WEBHOOK_SECRET) {
      const expectedSignature = crypto
        .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
        .update(bodyStr)
        .digest('hex');
      signatureValid = crypto.timingSafeEqual(
        Buffer.from(signature, 'hex'),
        Buffer.from(expectedSignature, 'hex')
      );
    }

    // 4. Upsert webhook record
    const webhookRecord = existing
      ? await prisma.razorpayWebhook.update({
          where: { id: existing.id },
          data: {
            signatureValid,
            processingStatus: 'PENDING',
            retryCount: { increment: 1 },
            payload: payload as Prisma.InputJsonValue,
          },
        })
      : await prisma.razorpayWebhook.create({
          data: {
            razorpayEventId,
            event,
            paymentId: paymentId ?? null,
            orderId: orderId ?? null,
            payload: payload as Prisma.InputJsonValue,
            signatureValid,
            processingStatus: 'PENDING',
          },
        });

    // Log receipt
    await prisma.paymentLog.create({
      data: {
        event: 'WEBHOOK_RECEIVED',
        paymentId: paymentId ?? null,
        result: 'SUCCESS',
        details: { event, razorpayEventId, signatureValid } as Prisma.InputJsonValue,
      },
    });

    if (!signatureValid) {
      await prisma.razorpayWebhook.update({
        where: { id: webhookRecord.id },
        data: { processingStatus: 'FAILED', processingError: 'Invalid signature', processedAt: new Date() },
      });
      await prisma.paymentLog.create({
        data: {
          event: 'SIGNATURE_VERIFICATION_FAILED',
          paymentId: paymentId ?? null,
          result: 'FAILURE',
          details: { razorpayEventId, event } as Prisma.InputJsonValue,
        },
      });
      logger.warn({ razorpayEventId, event }, 'Webhook signature verification failed');
      return;
    }

    // Log successful signature verification
    await prisma.paymentLog.create({
      data: {
        event: 'SIGNATURE_VERIFIED',
        paymentId: paymentId ?? null,
        result: 'SUCCESS',
        details: { razorpayEventId, event } as Prisma.InputJsonValue,
      },
    });

    // 5. Process based on event type
    let processingError: string | null = null;
    let tenantId: string | undefined;

    try {
      switch (event) {
        case 'payment.captured':
        case 'payment.authorized':
        case 'order.paid': {
          tenantId = await handlePaymentCaptured(payload, orderId, paymentId);
          break;
        }
        case 'payment.failed': {
          await handlePaymentFailed(payload, orderId, paymentId);
          break;
        }
        case 'refund.created':
        case 'refund.processed': {
          await handleRefund(payload, paymentId);
          break;
        }
        default:
          logger.info({ event }, 'Unhandled Razorpay webhook event');
      }
    } catch (err: any) {
      processingError = err.message ?? 'Processing error';
      logger.error({ err, event, razorpayEventId }, 'Webhook processing error');
    }

    // 6. Update webhook record with final status
    await prisma.razorpayWebhook.update({
      where: { id: webhookRecord.id },
      data: {
        processingStatus: processingError ? 'FAILED' : 'PROCESSED',
        processingError: processingError ?? null,
        processedAt: new Date(),
        tenantId: tenantId ?? null,
      },
    });

  } catch (err: any) {
    logger.error({ err }, 'Critical webhook handler error');
  }
});

// ─── Payment Captured Handler ─────────────────────────────────────────────────

async function handlePaymentCaptured(
  payload: any,
  orderId: string | undefined,
  paymentId: string | undefined
): Promise<string | undefined> {
  if (!orderId) return;

  // Find the transaction record (created during checkout)
  const txn = await prisma.paymentTransaction.findFirst({
    where: { razorpayOrderId: orderId },
    include: { tenant: true, subscription: true },
  });

  if (!txn) {
    logger.warn({ orderId }, 'No PaymentTransaction found for webhook order ID');
    return;
  }

  // Idempotency: already processed
  if (txn.status === 'SUCCESS' && txn.webhookVerified) {
    logger.info({ orderId }, 'Payment already confirmed, skipping');
    return txn.tenantId;
  }

  const paymentEntity = payload?.payload?.payment?.entity;
  const paymentMethod = paymentEntity?.method ?? null;

  // Update transaction
  await prisma.paymentTransaction.update({
    where: { id: txn.id },
    data: {
      status: 'SUCCESS',
      razorpayPaymentId: paymentId ?? null,
      paymentMethod,
      webhookVerified: true,
    },
  });

  // Activate subscription if pending
  if (txn.subscriptionId) {
    await prisma.tenantSubscription.update({
      where: { id: txn.subscriptionId },
      data: { status: 'ACTIVE', lastPaymentDate: new Date() },
    });

    await prisma.tenant.update({
      where: { id: txn.tenantId },
      data: { isActive: true, subscriptionTier: txn.planId ?? 'pro' },
    });
  }

  // Auto-generate invoice
  const settings = await prisma.billingSetting.findFirst();
  const invoicePrefix = settings?.invoicePrefix ?? 'INV';
  const gstRate = Number(settings?.gstPercentage ?? 18);

  const subtotal = Number(txn.amount);
  const gstAmount = parseFloat((subtotal * gstRate / 100).toFixed(2));
  const totalAmount = parseFloat((subtotal + gstAmount).toFixed(2));
  const invoiceNumber = `${invoicePrefix}-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;

  await prisma.subscriptionInvoice.create({
    data: {
      invoiceNumber,
      tenantId: txn.tenantId,
      subscriptionId: txn.subscriptionId ?? null,
      transactionId: txn.id,
      customerName: txn.customerName,
      customerEmail: txn.customerEmail,
      planName: txn.planId ?? 'Subscription',
      billingCycle: txn.billingCycle,
      subtotal: subtotal,
      gstRate: gstRate,
      gstAmount: gstAmount,
      discountAmount: Number(txn.discountAmount ?? 0),
      totalAmount: totalAmount,
      currency: txn.currency,
      status: 'ISSUED',
      paidAt: new Date(),
    },
  });

  // Log events
  await prisma.paymentLog.create({
    data: {
      tenantId: txn.tenantId,
      event: 'PAYMENT_SUCCESS',
      paymentId: paymentId ?? null,
      result: 'SUCCESS',
      details: { invoiceNumber, orderId, amount: txn.amount } as Prisma.InputJsonValue,
    },
  });

  await prisma.paymentLog.create({
    data: {
      tenantId: txn.tenantId,
      event: 'INVOICE_GENERATED',
      paymentId: paymentId ?? null,
      result: 'SUCCESS',
      details: { invoiceNumber } as Prisma.InputJsonValue,
    },
  });

  if (txn.subscriptionId) {
    await prisma.paymentLog.create({
      data: {
        tenantId: txn.tenantId,
        event: 'SUBSCRIPTION_ACTIVATED',
        paymentId: paymentId ?? null,
        result: 'SUCCESS',
        details: { subscriptionId: txn.subscriptionId } as Prisma.InputJsonValue,
      },
    });
  }

  logger.info({ orderId, paymentId, invoiceNumber }, 'Payment captured & invoice generated');
  return txn.tenantId;
}

// ─── Payment Failed Handler ───────────────────────────────────────────────────

async function handlePaymentFailed(
  payload: any,
  orderId: string | undefined,
  paymentId: string | undefined
) {
  const paymentEntity = payload?.payload?.payment?.entity;
  const errorData = paymentEntity?.error_code ? paymentEntity : payload?.payload?.payment?.entity;

  // Update existing transaction if exists
  if (orderId) {
    await prisma.paymentTransaction.updateMany({
      where: { razorpayOrderId: orderId, status: 'PENDING' },
      data: { status: 'FAILED', razorpayPaymentId: paymentId ?? null },
    });
  }

  // Create failed payment record
  await prisma.failedPayment.create({
    data: {
      razorpayOrderId: orderId ?? null,
      razorpayPaymentId: paymentId ?? null,
      customerEmail: paymentEntity?.email ?? 'unknown',
      customerName: paymentEntity?.contact ?? null,
      amount: paymentEntity?.amount ? paymentEntity.amount / 100 : 0,
      currency: paymentEntity?.currency ?? 'INR',
      paymentMethod: paymentEntity?.method ?? null,
      failureReason: errorData?.error_description ?? errorData?.description ?? 'Payment failed',
      razorpayErrorCode: errorData?.error_code ?? null,
      razorpayErrorDesc: errorData?.error_description ?? null,
      metadata: (errorData ?? {}) as Prisma.InputJsonValue,
    },
  });

  await prisma.paymentLog.create({
    data: {
      event: 'PAYMENT_FAILED',
      paymentId: paymentId ?? null,
      result: 'FAILURE',
      details: { orderId, errorCode: errorData?.error_code } as Prisma.InputJsonValue,
    },
  });
}

// ─── Refund Handler ───────────────────────────────────────────────────────────

async function handleRefund(payload: any, paymentId: string | undefined) {
  const refundEntity = payload?.payload?.refund?.entity;
  if (!refundEntity) return;

  const refundId = refundEntity.id;
  const existingRefund = await prisma.paymentRefund.findUnique({ where: { refundId } });
  if (existingRefund) return;

  const txn = paymentId
    ? await prisma.paymentTransaction.findFirst({ where: { razorpayPaymentId: paymentId } })
    : null;

  if (!txn) {
    logger.warn({ paymentId, refundId }, 'No transaction found for refund webhook');
    return;
  }

  const status = payload.event === 'refund.processed' ? 'PROCESSED' : 'PENDING';

  await prisma.paymentRefund.create({
    data: {
      refundId,
      transactionId: txn.id,
      tenantId: txn.tenantId,
      customerEmail: txn.customerEmail,
      customerName: txn.customerName,
      refundAmount: refundEntity.amount ? refundEntity.amount / 100 : 0,
      currency: refundEntity.currency ?? 'INR',
      reason: refundEntity.notes?.reason ?? null,
      status,
      razorpayData: (refundEntity ?? {}) as Prisma.InputJsonValue,
      refundedAt: status === 'PROCESSED' ? new Date() : null,
    },
  });

  await prisma.paymentLog.create({
    data: {
      tenantId: txn.tenantId,
      event: 'REFUND_PROCESSED',
      paymentId: paymentId ?? null,
      result: 'SUCCESS',
      details: { refundId, amount: refundEntity.amount / 100 } as Prisma.InputJsonValue,
    },
  });
}
