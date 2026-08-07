import { prisma } from '../../shared/database/prisma';
import { AppError } from '../../shared/utils/errors';

type PublicRegistrationIdentity = {
  email?: string | null;
  phone?: string | null;
  companyName?: string | null;
};

type DuplicateOptions = {
  allowEnquiryId?: string;
  allowVisitorSignupId?: string;
  allowSubscriptionPaymentId?: string;
};

type ConflictField = 'email' | 'phone' | 'companyName';

const cleanText = (value?: string | null) => value?.trim().replace(/\s+/g, ' ') || '';
export const normalizeRegistrationEmail = (value?: string | null) => cleanText(value).toLowerCase();
export const normalizeRegistrationPhone = (value?: string | null) => cleanText(value).replace(/\D/g, '');
export const normalizeRegistrationCompany = (value?: string | null) => cleanText(value);

function duplicateError(field: ConflictField, message: string, email?: string) {
  throw new AppError('DUPLICATE_REGISTRATION', message, 409, true, {
    field,
    redirectTo: '/login',
    loginEmail: email || undefined,
  });
}

function companyWhere(companyName: string) {
  return { equals: companyName, mode: 'insensitive' as const };
}

function samePhone(left?: string | null, right?: string | null) {
  const normalizedLeft = normalizeRegistrationPhone(left);
  const normalizedRight = normalizeRegistrationPhone(right);
  return !!normalizedLeft && !!normalizedRight && normalizedLeft === normalizedRight;
}

export async function assertPublicRegistrationUnique(
  identity: PublicRegistrationIdentity,
  options: DuplicateOptions = {}
) {
  const email = normalizeRegistrationEmail(identity.email);
  const phoneDigits = normalizeRegistrationPhone(identity.phone);
  const companyName = normalizeRegistrationCompany(identity.companyName);

  if (email) {
    const [user, signup, enquiry, payment] = await Promise.all([
      prisma.user.findUnique({ where: { email }, select: { id: true } }),
      prisma.visitorSignup.findFirst({
        where: {
          email: { equals: email, mode: 'insensitive' },
          ...(options.allowVisitorSignupId ? { id: { not: options.allowVisitorSignupId } } : {}),
        },
        select: { id: true },
      }),
      prisma.enquiry.findFirst({
        where: {
          email: { equals: email, mode: 'insensitive' },
          status: { notIn: ['SPAM', 'CLOSED_LOST', 'DECLINED'] },
          ...(options.allowEnquiryId ? { id: { not: options.allowEnquiryId } } : {}),
        },
        select: { id: true },
      }),
      prisma.subscriptionPayment.findFirst({
        where: {
          email: { equals: email, mode: 'insensitive' },
          status: { notIn: ['FAILED'] },
          ...(options.allowSubscriptionPaymentId ? { id: { not: options.allowSubscriptionPaymentId } } : {}),
        },
        select: { id: true },
      }),
    ]);

    if (user) duplicateError('email', 'This email is already registered. Please log in instead.', email);
    if (signup || enquiry || payment) {
      duplicateError('email', 'This email already exists in BuildFlow. Please log in or contact support if your approval is pending.', email);
    }
  }

  if (phoneDigits) {
    const [users, signups, enquiries, payments] = await Promise.all([
      prisma.user.findMany({ where: { phone: { not: null } }, select: { id: true, phone: true }, take: 2000 }),
      prisma.visitorSignup.findMany({
        where: {
          phone: { not: null },
          ...(options.allowVisitorSignupId ? { id: { not: options.allowVisitorSignupId } } : {}),
        },
        select: { id: true, phone: true },
        take: 2000,
      }),
      prisma.enquiry.findMany({
        where: {
          phone: { not: null },
          status: { notIn: ['SPAM', 'CLOSED_LOST', 'DECLINED'] },
          ...(options.allowEnquiryId ? { id: { not: options.allowEnquiryId } } : {}),
        },
        select: { id: true, phone: true },
        take: 2000,
      }),
      prisma.subscriptionPayment.findMany({
        where: {
          phone: { not: null },
          status: { notIn: ['FAILED'] },
          ...(options.allowSubscriptionPaymentId ? { id: { not: options.allowSubscriptionPaymentId } } : {}),
        },
        select: { id: true, phone: true },
        take: 2000,
      }),
    ]);

    if ([...users, ...signups, ...enquiries, ...payments].some((record) => samePhone(record.phone, phoneDigits))) {
      duplicateError('phone', 'This mobile number already exists in BuildFlow. Please log in or use a unique mobile number.', email);
    }
  }

  if (companyName) {
    const [tenant, signup, enquiry, payment] = await Promise.all([
      prisma.tenant.findFirst({
        where: { name: companyWhere(companyName), deletedAt: null },
        select: { id: true },
      }),
      prisma.visitorSignup.findFirst({
        where: {
          companyName: companyWhere(companyName),
          ...(options.allowVisitorSignupId ? { id: { not: options.allowVisitorSignupId } } : {}),
        },
        select: { id: true },
      }),
      prisma.enquiry.findFirst({
        where: {
          companyName: companyWhere(companyName),
          status: { notIn: ['SPAM', 'CLOSED_LOST', 'DECLINED'] },
          ...(options.allowEnquiryId ? { id: { not: options.allowEnquiryId } } : {}),
        },
        select: { id: true },
      }),
      prisma.subscriptionPayment.findFirst({
        where: {
          companyName: companyWhere(companyName),
          status: { notIn: ['FAILED'] },
          ...(options.allowSubscriptionPaymentId ? { id: { not: options.allowSubscriptionPaymentId } } : {}),
        },
        select: { id: true },
      }),
    ]);

    if (tenant || signup || enquiry || payment) {
      duplicateError('companyName', 'This company name already exists in BuildFlow. Please log in or contact support.', email);
    }
  }
}
