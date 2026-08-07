import { prisma } from '../../shared/database/prisma';
import { AppError } from '../../shared/utils/errors';
import {
  CATEGORY_PERMISSIONS,
  DEFAULT_SETTINGS,
  EffectiveSettings,
  MODULE_KEYS,
  ModuleKey,
  SENSITIVE_SETTING_PATTERNS,
  SettingsCategory,
  getCategorySchema,
  settingsSchema,
} from './settings.registry';

const COMPANY_PROFILE_PENDING_KEY = '__pendingCompanyProfileChange';

function asObject(value: unknown): Record<string, any> {
  if (!value) return {};
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }
  return typeof value === 'object' && !Array.isArray(value) ? value as Record<string, any> : {};
}

function deepMerge<T>(base: T, override: unknown): T {
  if (!override || typeof override !== 'object' || Array.isArray(override)) return base;
  const result: any = Array.isArray(base) ? [...base] : { ...(base as any) };
  for (const [key, value] of Object.entries(override as Record<string, any>)) {
    const current = result[key];
    if (
      current &&
      typeof current === 'object' &&
      !Array.isArray(current) &&
      value &&
      typeof value === 'object' &&
      !Array.isArray(value)
    ) {
      result[key] = deepMerge(current, value);
    } else {
      result[key] = value;
    }
  }
  return result;
}

function redact(value: any): any {
  if (Array.isArray(value)) return value.map(redact);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [
      key,
      SENSITIVE_SETTING_PATTERNS.some((pattern) => pattern.test(key)) ? '[REDACTED]' : redact(entry),
    ])
  );
}

function stripPendingSettings(settings: Record<string, any>) {
  const { [COMPANY_PROFILE_PENDING_KEY]: _pending, ...rest } = settings;
  return rest;
}

function cleanSettings(settings: Record<string, any>) {
  const allowed = new Set([...Object.keys(DEFAULT_SETTINGS), COMPANY_PROFILE_PENDING_KEY]);
  return Object.fromEntries(Object.entries(settings).filter(([key]) => allowed.has(key)));
}

async function validUserId(userId?: string) {
  if (!userId || userId === 'dev-bypass-user') return undefined;
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  return user?.id;
}

export class SettingsService {
  static resolveTenantSettings(rawSettings: unknown, tenantName?: string, tenantLogo?: string | null): EffectiveSettings {
    const tenantSettings = asObject(rawSettings);
    const merged = deepMerge(DEFAULT_SETTINGS, tenantSettings);
    const effective = settingsSchema.parse(merged);

    if (tenantName) {
      effective.companyProfile.legalName = tenantName;
      effective.companyProfile.displayName = tenantName;
    }

    return effective;
  }

  static async getEffectiveSettings(tenantId: string) {
    const tenant = await prisma.tenant.findFirst({
      where: { id: tenantId, deletedAt: null },
      select: { id: true, name: true, slug: true, logo: true, settings: true, updatedAt: true },
    });
    if (!tenant) throw AppError.notFound('Organization');

    return {
      tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug, updatedAt: tenant.updatedAt },
      settings: this.resolveTenantSettings(tenant.settings, tenant.name, tenant.logo),
      pendingCompanyProfileChange: asObject(tenant.settings)[COMPANY_PROFILE_PENDING_KEY] || null,
    };
  }

  static async getCategory(tenantId: string, category: SettingsCategory) {
    const effective = await this.getEffectiveSettings(tenantId);
    return {
      category,
      requiredPermission: CATEGORY_PERMISSIONS[category],
      updatedAt: effective.tenant.updatedAt,
      value: effective.settings[category],
    };
  }

  static async updateCategory(
    tenantId: string,
    category: SettingsCategory,
    value: unknown,
    context: { userId?: string; ipAddress?: string | null; userAgent?: string | null; expectedUpdatedAt?: string; reason?: string }
  ) {
    const categorySchema = getCategorySchema(category);
    const parsedValue = categorySchema.parse(value);

    const tenant = await prisma.tenant.findFirst({
      where: { id: tenantId, deletedAt: null },
      select: { id: true, name: true, logo: true, settings: true, updatedAt: true },
    });
    if (!tenant) throw AppError.notFound('Organization');

    if (context.expectedUpdatedAt && new Date(context.expectedUpdatedAt).getTime() !== tenant.updatedAt.getTime()) {
      throw AppError.conflict('Settings changed since you loaded this page. Refresh and try again.');
    }

    const previousEffective = this.resolveTenantSettings(tenant.settings, tenant.name, tenant.logo);
    const currentRaw = cleanSettings(asObject(tenant.settings));
    const nextRaw = { ...currentRaw, [category]: parsedValue };
    const nextEffective = settingsSchema.parse(deepMerge(DEFAULT_SETTINGS, nextRaw));
    const actorId = await validUserId(context.userId);

    if (category === 'companyProfile') {
      const requestedProfile = {
        ...parsedValue,
        legalName: previousEffective.companyProfile.legalName,
        displayName: previousEffective.companyProfile.displayName,
      };
      const pendingValue = {
        id: `cp-${Date.now()}`,
        status: 'pending',
        requestedAt: new Date().toISOString(),
        requestedBy: actorId || context.userId || null,
        reason: context.reason || undefined,
        previous: previousEffective.companyProfile,
        requested: requestedProfile,
      };
      const pendingRaw = { ...currentRaw, [COMPANY_PROFILE_PENDING_KEY]: pendingValue };

      const updated = await prisma.tenant.update({
        where: { id: tenantId },
        data: { settings: pendingRaw },
        select: { id: true, name: true, slug: true, logo: true, settings: true, updatedAt: true },
      });

      await prisma.auditLog.create({
        data: {
          tenantId,
          userId: actorId,
          action: 'REQUEST_UPDATE',
          entity: 'TenantSettings',
          entityId: tenantId,
          changes: {
            category,
            previous: redact(previousEffective.companyProfile),
            requested: redact(requestedProfile),
            reason: context.reason || undefined,
          },
          ipAddress: context.ipAddress || null,
          userAgent: context.userAgent || null,
          metadata: { source: 'workspace-settings', requiresSuperAdminApproval: true },
        },
      });

      return {
        tenant: { id: updated.id, name: updated.name, slug: updated.slug, updatedAt: updated.updatedAt },
        settings: this.resolveTenantSettings(updated.settings, updated.name, updated.logo),
        pendingCompanyProfileChange: pendingValue,
      };
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.tenant.update({
        where: { id: tenantId },
        data: {
          settings: nextRaw,
        },
        select: { id: true, name: true, slug: true, logo: true, settings: true, updatedAt: true },
      });

      await tx.auditLog.create({
        data: {
          tenantId,
          userId: actorId,
          action: 'UPDATE',
          entity: 'TenantSettings',
          entityId: tenantId,
          changes: {
            category,
            previous: redact(previousEffective[category]),
            next: redact(parsedValue),
            reason: context.reason || undefined,
          },
          ipAddress: context.ipAddress || null,
          userAgent: context.userAgent || null,
          metadata: { source: 'workspace-settings' },
        },
      });

      return {
        tenant: { id: updated.id, name: updated.name, slug: updated.slug, updatedAt: updated.updatedAt },
        settings: this.resolveTenantSettings(updated.settings, updated.name, updated.logo),
        pendingCompanyProfileChange: asObject(updated.settings)[COMPANY_PROFILE_PENDING_KEY] || null,
      };
    });
  }

  static async listCompanyProfileChangeRequests() {
    const tenants = await prisma.tenant.findMany({
      where: { deletedAt: null },
      select: { id: true, name: true, slug: true, settings: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
    });

    return tenants
      .map((tenant) => ({
        tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug, updatedAt: tenant.updatedAt },
        request: asObject(tenant.settings)[COMPANY_PROFILE_PENDING_KEY],
      }))
      .filter((entry) => entry.request?.status === 'pending');
  }

  static async approveCompanyProfileChange(
    tenantId: string,
    context: { userId?: string; ipAddress?: string | null; userAgent?: string | null; reason?: string }
  ) {
    const tenant = await prisma.tenant.findFirst({
      where: { id: tenantId, deletedAt: null },
      select: { id: true, name: true, logo: true, settings: true },
    });
    if (!tenant) throw AppError.notFound('Organization');

    const currentRaw = cleanSettings(asObject(tenant.settings));
    const pending = currentRaw[COMPANY_PROFILE_PENDING_KEY];
    if (!pending || pending.status !== 'pending') throw AppError.notFound('Pending company profile change');

    const approvedValue = {
      ...getCategorySchema('companyProfile').parse(pending.requested),
      legalName: tenant.name,
      displayName: tenant.name,
    };
    const approvedSettings = stripPendingSettings({ ...currentRaw, companyProfile: approvedValue });
    const actorId = await validUserId(context.userId);

    return prisma.$transaction(async (tx) => {
      const updated = await tx.tenant.update({
        where: { id: tenantId },
        data: {
          settings: approvedSettings,
        },
        select: { id: true, name: true, slug: true, logo: true, settings: true, updatedAt: true },
      });

      await tx.auditLog.create({
        data: {
          tenantId,
          userId: actorId,
          action: 'APPROVE_UPDATE',
          entity: 'TenantSettings',
          entityId: tenantId,
          changes: {
            category: 'companyProfile',
            previous: redact(pending.previous),
            approved: redact(approvedValue),
            reason: context.reason || undefined,
          },
          ipAddress: context.ipAddress || null,
          userAgent: context.userAgent || null,
          metadata: { source: 'super-admin-settings' },
        },
      });

      return {
        tenant: { id: updated.id, name: updated.name, slug: updated.slug, updatedAt: updated.updatedAt },
        settings: this.resolveTenantSettings(updated.settings, updated.name, updated.logo),
        pendingCompanyProfileChange: null,
      };
    });
  }

  static async rejectCompanyProfileChange(
    tenantId: string,
    context: { userId?: string; ipAddress?: string | null; userAgent?: string | null; reason?: string }
  ) {
    const tenant = await prisma.tenant.findFirst({
      where: { id: tenantId, deletedAt: null },
      select: { id: true, name: true, slug: true, logo: true, settings: true },
    });
    if (!tenant) throw AppError.notFound('Organization');

    const currentRaw = cleanSettings(asObject(tenant.settings));
    const pending = currentRaw[COMPANY_PROFILE_PENDING_KEY];
    if (!pending || pending.status !== 'pending') throw AppError.notFound('Pending company profile change');

    const nextSettings = stripPendingSettings(currentRaw);
    const actorId = await validUserId(context.userId);

    const updated = await prisma.tenant.update({
      where: { id: tenantId },
      data: { settings: nextSettings },
      select: { id: true, name: true, slug: true, logo: true, settings: true, updatedAt: true },
    });

    await prisma.auditLog.create({
      data: {
        tenantId,
        userId: actorId,
        action: 'REJECT_UPDATE',
        entity: 'TenantSettings',
        entityId: tenantId,
        changes: {
          category: 'companyProfile',
          rejected: redact(pending.requested),
          reason: context.reason || undefined,
        },
        ipAddress: context.ipAddress || null,
        userAgent: context.userAgent || null,
        metadata: { source: 'super-admin-settings' },
      },
    });

    return {
      tenant: { id: updated.id, name: updated.name, slug: updated.slug, updatedAt: updated.updatedAt },
      settings: this.resolveTenantSettings(updated.settings, updated.name, updated.logo),
      pendingCompanyProfileChange: null,
    };
  }

  static async resetCategory(
    tenantId: string,
    category: SettingsCategory,
    context: { userId?: string; ipAddress?: string | null; userAgent?: string | null; reason?: string }
  ) {
    return this.updateCategory(tenantId, category, DEFAULT_SETTINGS[category], context);
  }

  static async moduleAvailability(tenantId: string) {
    await this.getEffectiveSettings(tenantId);
    return Object.fromEntries(MODULE_KEYS.map((key) => [key, true])) as Record<ModuleKey, boolean>;
  }

  static isModuleEnabled(_settings: EffectiveSettings, _moduleKey: ModuleKey) {
    return true;
  }

  static async assertModuleEnabled(tenantId: string, moduleKey: ModuleKey) {
    const { settings } = await this.getEffectiveSettings(tenantId);
    if (!this.isModuleEnabled(settings, moduleKey)) {
      throw AppError.forbidden(`The ${moduleKey} module is disabled for this workspace`);
    }
  }

  static async getAuditHistory(tenantId: string, category?: SettingsCategory) {
    return prisma.auditLog.findMany({
      where: {
        tenantId,
        entity: 'TenantSettings',
        ...(category ? { changes: { path: ['category'], equals: category } as any } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    });
  }
}
