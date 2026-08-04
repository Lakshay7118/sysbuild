import { Request, Response, NextFunction } from 'express';
import { prisma, getTenantPrisma } from '../database/prisma';
import { AppError } from '../utils/errors';
import { logger } from '../utils/logger';
import { isAuthDisabled } from './auth.middleware';

function normalizePermissions(value: any): string[] {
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

/**
 * Tenant resolution middleware - extracts tenantId from the request context
 * and attaches a scoped Prisma client.
 */
export async function resolveTenant(req: Request, _res: Response, next: NextFunction) {
  try {
    const requestedTenant = req.headers['x-tenant-id'] as string | undefined;
    const rawTenant = req.user?.isSuperAdmin
      ? requestedTenant || req.user?.tenantId
      : req.user?.tenantId || requestedTenant;

    let tenantLookup = rawTenant;
    if (!tenantLookup && isAuthDisabled()) {
      const firstTenant = await prisma.tenant.findFirst({
        where: { isActive: true, deletedAt: null },
        orderBy: { createdAt: 'asc' },
      });
      tenantLookup = firstTenant?.id;
    }

    if (!tenantLookup) {
      if (req.user?.isSuperAdmin) {
        return next();
      }
      throw AppError.badRequest('Tenant context is required.');
    }

    let activeTenant = await prisma.tenant.findFirst({
      where: {
        OR: [{ id: tenantLookup }, { slug: tenantLookup }],
        isActive: true,
        deletedAt: null,
      }
    });

    if (!activeTenant && isAuthDisabled()) {
      activeTenant = await prisma.tenant.findFirst({
        where: { isActive: true, deletedAt: null },
        orderBy: { createdAt: 'asc' },
      });
    }

    const tenantId = activeTenant?.id;

    if (!tenantId) {
      if (req.user?.isSuperAdmin) {
        return next();
      }
      throw AppError.badRequest('Tenant context is required.');
    }

    req.tenantId = tenantId;
    req.tenantPrisma = getTenantPrisma(tenantId);

    next();
  } catch (error) {
    if (error instanceof AppError) {
      return next(error);
    }
    logger.error({ err: error }, 'Tenant resolution error');
    next(AppError.internal('Failed to resolve tenant context'));
  }
}

/**
 * Verifies that the authenticated user is an active member of the tenant.
 */
export async function verifyTenantMembership(req: Request, _res: Response, next: NextFunction) {
  try {
    if (isAuthDisabled()) {
      if (req.user) {
        req.user.role = 'super-admin';
        req.user.permissions = ['*'];
        req.user.isSuperAdmin = true;
      }
      return next();
    }

    if (!req.user || !req.tenantId) {
      throw AppError.unauthorized('Authentication and tenant context required');
    }

    // Super admins bypass tenant membership checks for platform-level operations.
    if (req.user.isSuperAdmin || req.user.role === 'SUPER_ADMIN' || req.user.role === 'super-admin') {
      return next();
    }

    const membership = await prisma.tenantUser.findUnique({
      where: {
        tenantId_userId: {
          tenantId: req.tenantId,
          userId: req.user.userId,
        },
      },
      include: {
        role: true,
        tenant: { select: { isActive: true } },
      },
    });

    if (!membership) {
      throw AppError.forbidden('You are not a member of this organization');
    }

    if (!membership.tenant.isActive) {
      throw AppError.forbidden('This organization has been deactivated');
    }

    if (membership.status !== 'active') {
      throw AppError.forbidden('Your membership in this organization is not active');
    }

    if (!membership.role) {
      throw AppError.forbidden('Your membership does not have an active role assigned');
    }

    // Attach role info to request for RBAC.
    req.user.role = membership.role.slug;
    req.user.permissions = normalizePermissions(membership.role.permissions);

    next();
  } catch (error) {
    if (error instanceof AppError) {
      return next(error);
    }
    logger.error({ err: error }, 'Tenant membership verification error');
    next(AppError.internal('Failed to verify tenant membership'));
  }
}
