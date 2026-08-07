import { Request, Response, NextFunction } from 'express';
import { prisma } from '../database/prisma';
import { AppError } from '../utils/errors';
import { isAuthDisabled } from './auth.middleware';
import { normalizeModuleList, hasModuleAccess, ALL_MODULES } from '../utils/module-access';

function normalizeJsonArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

async function resolveTenantModules(tenantId: string) {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: {
      settings: true,
      subscriptions: {
        where: { status: { in: ['ACTIVE', 'TRIAL'] } },
        orderBy: { createdAt: 'desc' },
        take: 1,
        include: { plan: true },
      },
    },
  });

  const activePlanModules = tenant?.subscriptions?.[0]?.plan?.includedModules;
  const settings = tenant?.settings && typeof tenant.settings === 'object' && !Array.isArray(tenant.settings)
    ? tenant.settings as Record<string, unknown>
    : {};
  const planModuleList = normalizeJsonArray(activePlanModules);
  const settingsModules = settings.enabledModules || settings.modules || settings.interestedModules || [];
  const settingsModuleList = normalizeJsonArray(settingsModules);

  if (planModuleList.length > 0) return normalizeModuleList(planModuleList);
  if (settingsModuleList.length > 0) return normalizeModuleList(settingsModuleList);
  return [...ALL_MODULES];
}

export function requireModuleEntitlement(moduleSlug: string) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      if ((isAuthDisabled() && (!req.user || req.user.userId === 'dev-bypass-user')) || req.user?.isSuperAdmin) {
        return next();
      }

      if (!req.tenantId) {
        throw AppError.badRequest('Tenant context is required.');
      }

      const enabledModules = await resolveTenantModules(req.tenantId);
      if (!hasModuleAccess(enabledModules, moduleSlug)) {
        throw AppError.forbidden(`This organization does not have access to the ${moduleSlug} module.`);
      }

      req.enabledModules = enabledModules;
      return next();
    } catch (error) {
      return next(error);
    }
  };
}
