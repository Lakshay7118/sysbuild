import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import { isAuthDisabled } from './auth.middleware';

// Define system permissions
export const PERMISSIONS = {
  // CRM
  CRM_READ: 'crm:read',
  CRM_CREATE: 'crm:create',
  CRM_UPDATE: 'crm:update',
  CRM_DELETE: 'crm:delete',
  CRM_WRITE: 'crm:update',

  // Sales
  SALES_READ: 'sales:read',
  SALES_CREATE: 'sales:create',
  SALES_UPDATE: 'sales:update',
  SALES_DELETE: 'sales:delete',
  SALES_WRITE: 'sales:update',

  // Projects
  PROJECTS_READ: 'projects:read',
  PROJECTS_CREATE: 'projects:create',
  PROJECTS_UPDATE: 'projects:update',
  PROJECTS_DELETE: 'projects:delete',
  PROJECTS_WRITE: 'projects:update',

  // HR
  HR_READ: 'hr:read',
  HR_CREATE: 'hr:create',
  HR_UPDATE: 'hr:update',
  HR_DELETE: 'hr:delete',
  HR_WRITE: 'hr:update',

  // Finance
  FINANCE_READ: 'finance:read',
  FINANCE_CREATE: 'finance:create',
  FINANCE_UPDATE: 'finance:update',
  FINANCE_DELETE: 'finance:delete',
  FINANCE_WRITE: 'finance:update',

  // Inventory
  INVENTORY_READ: 'inventory:read',
  INVENTORY_CREATE: 'inventory:create',
  INVENTORY_UPDATE: 'inventory:update',
  INVENTORY_DELETE: 'inventory:delete',
  INVENTORY_WRITE: 'inventory:update',

  // Procurement
  PROCUREMENT_READ: 'procurement:read',
  PROCUREMENT_CREATE: 'procurement:create',
  PROCUREMENT_UPDATE: 'procurement:update',
  PROCUREMENT_DELETE: 'procurement:delete',
  PROCUREMENT_APPROVE: 'procurement:approve',
  PROCUREMENT_WRITE: 'procurement:update',

  // Site Operations
  SITE_OPS_READ: 'site-ops:read',
  SITE_OPS_CREATE: 'site-ops:create',
  SITE_OPS_UPDATE: 'site-ops:update',
  SITE_OPS_DELETE: 'site-ops:delete',
  SITE_OPS_WRITE: 'site-ops:update',

  // Planning
  PLANNING_READ: 'planning:read',
  PLANNING_CREATE: 'planning:create',
  PLANNING_UPDATE: 'planning:update',
  PLANNING_DELETE: 'planning:delete',
  PLANNING_WRITE: 'planning:update',

  // Documents
  DOCUMENTS_READ: 'documents:read',
  DOCUMENTS_CREATE: 'documents:create',
  DOCUMENTS_UPDATE: 'documents:update',
  DOCUMENTS_DELETE: 'documents:delete',
  DOCUMENTS_APPROVE: 'documents:approve',
  DOCUMENTS_WRITE: 'documents:update',

  // Admin
  ADMIN_READ: 'admin:read',
  ADMIN_CREATE: 'admin:create',
  ADMIN_UPDATE: 'admin:update',
  ADMIN_DELETE: 'admin:delete',
  ADMIN_WRITE: 'admin:update',
  ADMIN_MANAGE_ROLES: 'admin:manage-roles',
  ADMIN_MANAGE_USERS: 'admin:manage-users',
  ADMIN_VIEW_AUDIT: 'admin:view-audit',
  ADMIN_SETTINGS: 'admin:settings',

  // Workspace Settings
  SETTINGS_READ: 'settings:read',
  SETTINGS_ORGANIZATION_MANAGE: 'settings:organization:manage',
  SETTINGS_FINANCE_MANAGE: 'settings:finance:manage',
  SETTINGS_WORKFLOWS_MANAGE: 'settings:workflows:manage',
  SETTINGS_SECURITY_MANAGE: 'settings:security:manage',
  SETTINGS_INTEGRATIONS_MANAGE: 'settings:integrations:manage',

  // Resources
  RESOURCES_READ: 'resources:read',
  RESOURCES_CREATE: 'resources:create',
  RESOURCES_UPDATE: 'resources:update',
  RESOURCES_DELETE: 'resources:delete',
  RESOURCES_WRITE: 'resources:update',
} as const;

// Default role permission mappings
export const ROLE_PERMISSIONS: Record<string, string[]> = {
  'super-admin': Object.values(PERMISSIONS),
  'company-owner': Object.values(PERMISSIONS),
  'company-admin': Object.values(PERMISSIONS),
  'project-manager': [
    PERMISSIONS.CRM_READ, PERMISSIONS.CRM_CREATE, PERMISSIONS.CRM_UPDATE, PERMISSIONS.CRM_WRITE,
    PERMISSIONS.SALES_READ, PERMISSIONS.SALES_CREATE, PERMISSIONS.SALES_WRITE,
    PERMISSIONS.PROJECTS_READ, PERMISSIONS.PROJECTS_CREATE, PERMISSIONS.PROJECTS_UPDATE, PERMISSIONS.PROJECTS_DELETE, PERMISSIONS.PROJECTS_WRITE,
    PERMISSIONS.PROCUREMENT_READ, PERMISSIONS.PROCUREMENT_CREATE, PERMISSIONS.PROCUREMENT_UPDATE, PERMISSIONS.PROCUREMENT_WRITE,
    PERMISSIONS.SITE_OPS_READ, PERMISSIONS.SITE_OPS_CREATE, PERMISSIONS.SITE_OPS_UPDATE, PERMISSIONS.SITE_OPS_WRITE,
    PERMISSIONS.PLANNING_READ, PERMISSIONS.PLANNING_CREATE, PERMISSIONS.PLANNING_UPDATE, PERMISSIONS.PLANNING_DELETE, PERMISSIONS.PLANNING_WRITE,
    PERMISSIONS.DOCUMENTS_READ, PERMISSIONS.DOCUMENTS_CREATE, PERMISSIONS.DOCUMENTS_UPDATE, PERMISSIONS.DOCUMENTS_WRITE,
    PERMISSIONS.INVENTORY_READ,
    PERMISSIONS.FINANCE_READ,
    PERMISSIONS.HR_READ,
  ],
  'hr-manager': [
    PERMISSIONS.HR_READ, PERMISSIONS.HR_CREATE, PERMISSIONS.HR_UPDATE, PERMISSIONS.HR_DELETE, PERMISSIONS.HR_WRITE,
    PERMISSIONS.FINANCE_READ,
    PERMISSIONS.DOCUMENTS_READ, PERMISSIONS.DOCUMENTS_CREATE, PERMISSIONS.DOCUMENTS_WRITE,
  ],
  'finance-admin': [
    PERMISSIONS.FINANCE_READ, PERMISSIONS.FINANCE_CREATE, PERMISSIONS.FINANCE_UPDATE, PERMISSIONS.FINANCE_DELETE, PERMISSIONS.FINANCE_WRITE,
    PERMISSIONS.PROCUREMENT_READ,
    PERMISSIONS.SALES_READ,
    PERMISSIONS.DOCUMENTS_READ,
    PERMISSIONS.HR_READ,
  ],
  'site-engineer': [
    PERMISSIONS.PROJECTS_READ,
    PERMISSIONS.SITE_OPS_READ, PERMISSIONS.SITE_OPS_CREATE, PERMISSIONS.SITE_OPS_UPDATE, PERMISSIONS.SITE_OPS_WRITE,
    PERMISSIONS.PLANNING_READ, PERMISSIONS.PLANNING_WRITE,
    PERMISSIONS.DOCUMENTS_READ, PERMISSIONS.DOCUMENTS_CREATE, PERMISSIONS.DOCUMENTS_WRITE,
    PERMISSIONS.INVENTORY_READ, PERMISSIONS.INVENTORY_WRITE,
    PERMISSIONS.PROCUREMENT_READ, PERMISSIONS.PROCUREMENT_CREATE, PERMISSIONS.PROCUREMENT_WRITE,
  ],
  'crm-agent': [
    PERMISSIONS.CRM_READ, PERMISSIONS.CRM_CREATE, PERMISSIONS.CRM_UPDATE, PERMISSIONS.CRM_WRITE,
    PERMISSIONS.SALES_READ, PERMISSIONS.SALES_CREATE, PERMISSIONS.SALES_UPDATE, PERMISSIONS.SALES_WRITE,
    PERMISSIONS.DOCUMENTS_READ,
  ],
  'procurement-officer': [
    PERMISSIONS.PROCUREMENT_READ, PERMISSIONS.PROCUREMENT_CREATE, PERMISSIONS.PROCUREMENT_UPDATE, PERMISSIONS.PROCUREMENT_APPROVE, PERMISSIONS.PROCUREMENT_WRITE,
    PERMISSIONS.INVENTORY_READ, PERMISSIONS.INVENTORY_CREATE, PERMISSIONS.INVENTORY_UPDATE, PERMISSIONS.INVENTORY_WRITE,
    PERMISSIONS.DOCUMENTS_READ, PERMISSIONS.DOCUMENTS_CREATE, PERMISSIONS.DOCUMENTS_WRITE,
  ],
  'employee': [
    PERMISSIONS.PROJECTS_READ,
    PERMISSIONS.HR_READ,
    PERMISSIONS.DOCUMENTS_READ,
    PERMISSIONS.PLANNING_READ,
    PERMISSIONS.SITE_OPS_READ,
  ],
};

function normalizePermission(permission: string) {
  const value = permission.trim().toLowerCase();
  if (value.endsWith('_*')) {
    return `${value.slice(0, -2).replace(/_/g, '-')}:*`;
  }
  return value;
}

function permissionMatches(granted: string, required: string) {
  const normalizedGranted = normalizePermission(granted);
  const normalizedRequired = normalizePermission(required);
  if (normalizedGranted === '*') return true;
  if (normalizedGranted === normalizedRequired) return true;
  if (normalizedGranted.endsWith(':*')) {
    return normalizedRequired.startsWith(normalizedGranted.slice(0, -1));
  }
  if (normalizedGranted.endsWith('-*')) {
    return normalizedRequired.startsWith(normalizedGranted.slice(0, -1));
  }
  return false;
}

/**
 * RBAC middleware factory - checks if the user has the required permission(s).
 * @param requiredPermissions - One or more permissions. User must have at least one (OR logic).
 */
export function requirePermission(...requiredPermissions: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (isAuthDisabled() && (!req.user || req.user.userId === 'dev-bypass-user')) {
      return next();
    }

    if (!req.user) {
      return next(AppError.unauthorized());
    }

    // Super admins bypass all permission checks
    if (req.user.isSuperAdmin) {
      return next();
    }

    const userRole = req.user.role;
    if (!userRole) {
      return next(AppError.forbidden('No role assigned'));
    }

    const dynamicPerms = Array.isArray(req.user.permissions) ? req.user.permissions : [];
    const rolePerms = dynamicPerms.length > 0 ? dynamicPerms : (ROLE_PERMISSIONS[userRole] || []);
    const hasPermission = requiredPermissions.some((requiredPermission) =>
      rolePerms.some((grantedPermission) => permissionMatches(grantedPermission, requiredPermission))
    );

    if (!hasPermission) {
      return next(
        AppError.forbidden(
          `Insufficient permissions. Required: ${requiredPermissions.join(' or ')}`
        )
      );
    }

    next();
  };
}

export function requireSuperAdmin(req: Request, _res: Response, next: NextFunction) {
  if (isAuthDisabled() && (!req.user || req.user.userId === 'dev-bypass-user')) {
    return next();
  }

  if (!req.user) {
    return next(AppError.unauthorized());
  }

  if (!req.user.isSuperAdmin) {
    return next(AppError.forbidden('Super Admin access required'));
  }

  next();
}

/**
 * Checks if the user has a specific role (or higher).
 */
export function requireRole(...allowedRoles: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (isAuthDisabled() && (!req.user || req.user.userId === 'dev-bypass-user')) {
      return next();
    }

    if (!req.user) {
      return next(AppError.unauthorized());
    }

    if (req.user.isSuperAdmin) {
      return next();
    }

    const userRole = req.user.role;
    if (!userRole || !allowedRoles.includes(userRole)) {
      return next(AppError.forbidden(`Role '${userRole}' is not authorized for this action`));
    }

    next();
  };
}
