import { z } from 'zod';

export const MODULE_KEYS = [
  'dashboard',
  'crm',
  'projects',
  'procurement',
  'resources',
  'hr',
  'site-operations',
  'finance',
  'documents',
  'administration',
  'ai-copilot',
] as const;

export type ModuleKey = typeof MODULE_KEYS[number];

export const SETTINGS_PERMISSIONS = {
  READ: 'settings:read',
  ORGANIZATION_MANAGE: 'settings:organization:manage',
  FINANCE_MANAGE: 'settings:finance:manage',
  WORKFLOWS_MANAGE: 'settings:workflows:manage',
  SECURITY_MANAGE: 'settings:security:manage',
} as const;

const businessHoursSchema = z.object({
  start: z.string().regex(/^\d{2}:\d{2}$/).default('09:00'),
  end: z.string().regex(/^\d{2}:\d{2}$/).default('18:00'),
});

const taxCodeSchema = z.object({
  code: z.string().min(1).max(24),
  name: z.string().min(1).max(80),
  rate: z.coerce.number().min(0).max(100),
  isDefault: z.boolean().default(false),
});

const approvalPolicySchema = z.object({
  enabled: z.boolean().default(false),
  autoApproveBelow: z.coerce.number().min(0).default(0),
  requireApprovalAbove: z.coerce.number().min(0).default(0),
  escalationHours: z.coerce.number().int().min(1).max(720).default(48),
});

export const settingsSchema = z.object({
  companyProfile: z.object({
    legalName: z.string().min(1).max(160),
    displayName: z.string().min(1).max(120),
    registrationNumber: z.string().max(80).optional().default(''),
    taxRegistrationNumber: z.string().max(80).optional().default(''),
    registeredAddress: z.string().max(500).optional().default(''),
    operationalAddress: z.string().max(500).optional().default(''),
    email: z.string().email().optional().or(z.literal('')).default(''),
    phone: z.string().max(40).optional().default(''),
    website: z.string().url().optional().or(z.literal('')).default(''),
    country: z.string().min(2).max(80).default('India'),
    language: z.string().min(2).max(16).default('en'),
    locale: z.string().min(2).max(24).default('en-IN'),
    timeZone: z.string().min(1).max(80).default('Asia/Kolkata'),
    dateFormat: z.string().min(1).max(24).default('dd/MM/yyyy'),
    timeFormat: z.enum(['12h', '24h']).default('24h'),
    weekStartDay: z.enum(['sunday', 'monday']).default('monday'),
    financialYearStartMonth: z.coerce.number().int().min(1).max(12).default(4),
    measurementUnits: z.enum(['metric', 'imperial']).default('metric'),
    workingDays: z.array(z.string()).default(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']),
    businessHours: businessHoursSchema.default({ start: '09:00', end: '18:00' }),
  }),
  finance: z.object({
    baseCurrency: z.string().min(3).max(3).default('INR'),
    currencySymbol: z.string().min(1).max(8).default('₹'),
    symbolPlacement: z.enum(['before', 'after']).default('before'),
    decimalPrecision: z.coerce.number().int().min(0).max(4).default(2),
    taxMode: z.enum(['exclusive', 'inclusive']).default('exclusive'),
    defaultTaxRate: z.coerce.number().min(0).max(100).default(0),
    taxCodes: z.array(taxCodeSchema).default([]),
    paymentTermsDays: z.coerce.number().int().min(0).max(365).default(30),
    roundingMethod: z.enum(['nearest', 'up', 'down']).default('nearest'),
    accountingLockDate: z.string().datetime().optional().or(z.literal('')).default(''),
    budgetWarningThreshold: z.coerce.number().min(0).max(100).default(80),
    budgetBlockingThreshold: z.coerce.number().min(0).max(100).default(100),
    defaultBankDetails: z.string().max(1000).optional().default(''),
  }).default({}),
  approvals: z.record(z.string(), approvalPolicySchema).default({
    purchaseRequest: { enabled: false, autoApproveBelow: 0, requireApprovalAbove: 0, escalationHours: 48 },
    expense: { enabled: false, autoApproveBelow: 0, requireApprovalAbove: 0, escalationHours: 48 },
  }),
  security: z.object({
    passwordMinLength: z.coerce.number().int().min(8).max(128).default(8),
    requireMfaRoles: z.array(z.string()).default([]),
    sessionDurationMinutes: z.coerce.number().int().min(15).max(43200).default(900),
    failedLoginLockoutAttempts: z.coerce.number().int().min(1).max(20).default(5),
    invitationExpiryDays: z.coerce.number().int().min(1).max(90).default(7),
    loginAlertsEnabled: z.boolean().default(true),
    idleTimeoutMinutes: z.coerce.number().int().min(5).max(1440).default(60),
  }).default({}),
  documents: z.object({
    maxUploadSizeMb: z.coerce.number().int().min(1).max(100).default(10),
    allowedExtensions: z.array(z.string()).default(['pdf', 'png', 'jpg', 'jpeg', 'docx', 'xlsx']),
    versioningPolicy: z.enum(['off', 'manual', 'automatic']).default('manual'),
    retentionDays: z.coerce.number().int().min(0).max(3650).default(0),
    documentApprovalRequired: z.boolean().default(false),
    defaultPdfTemplate: z.string().max(80).default('standard'),
  }).default({}),
});

export type EffectiveSettings = z.infer<typeof settingsSchema>;
export type SettingsCategory = keyof EffectiveSettings;

export const DEFAULT_SETTINGS: EffectiveSettings = settingsSchema.parse({
  companyProfile: {
    legalName: 'BuildFlow ERP',
    displayName: 'BuildFlow ERP',
  },
});

export const SETTINGS_CATEGORIES = Object.keys(DEFAULT_SETTINGS) as SettingsCategory[];

export const CATEGORY_PERMISSIONS: Record<SettingsCategory, string> = {
  companyProfile: SETTINGS_PERMISSIONS.ORGANIZATION_MANAGE,
  finance: SETTINGS_PERMISSIONS.FINANCE_MANAGE,
  approvals: SETTINGS_PERMISSIONS.WORKFLOWS_MANAGE,
  security: SETTINGS_PERMISSIONS.SECURITY_MANAGE,
  documents: SETTINGS_PERMISSIONS.ORGANIZATION_MANAGE,
};

export const SENSITIVE_SETTING_PATTERNS = [/password/i, /token/i, /secret/i, /apiKey/i, /credential/i, /smtp/i, /signing/i];

export function getCategorySchema(category: SettingsCategory) {
  return settingsSchema.shape[category];
}
