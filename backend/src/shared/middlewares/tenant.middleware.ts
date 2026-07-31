import { Request, Response, NextFunction } from 'express';
import { prisma, getTenantPrisma } from '../database/prisma';
import { AppError } from '../utils/errors';
import { logger } from '../utils/logger';

/**
 * Tenant resolution middleware - extracts tenantId from JWT or header,
 * verifies membership, and attaches a scoped Prisma client.
 */
export async function resolveTenant(req: Request, _res: Response, next: NextFunction) {
  try {
    const requestedTenant = req.headers['x-tenant-id'] as string | undefined;
    const rawTenant = req.user?.isSuperAdmin
      ? requestedTenant || req.user?.tenantId
      : req.user?.tenantId || requestedTenant;

    if (!rawTenant) {
      if (req.user?.isSuperAdmin) {
        return next();
      }
      throw AppError.badRequest('Tenant context is required.');
    }

    const activeTenant = await prisma.tenant.findFirst({
      where: {
        OR: [{ id: rawTenant }, { slug: rawTenant }],
        isActive: true,
        deletedAt: null,
      }
    });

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

    // Attach role info to request for RBAC
    req.user.role = membership.role.slug;

    next();
  } catch (error) {
    if (error instanceof AppError) {
      return next(error);
    }
    logger.error({ err: error }, 'Tenant membership verification error');
    next(AppError.internal('Failed to verify tenant membership'));
  }
}
