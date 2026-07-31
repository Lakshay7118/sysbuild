
import { Router } from 'express';
import { AdminController } from './admin.controller';
import {
  authenticate,
  resolveTenant,
  verifyTenantMembership,
  requirePermission,
  requireRole,
  PERMISSIONS,
  validate,
  auditLog,
} from '../../shared/middlewares';
import {
  updateUserSchema,
  createRoleSchema,
  updateRoleSchema,
  updateTenantSettingsSchema,
} from './admin.schema';

const router = Router();

router.use(authenticate, resolveTenant, verifyTenantMembership);

const isCompanyAdmin = requireRole('company-owner', 'company-admin');

// Dashboard
router.get('/dashboard', requirePermission(PERMISSIONS.ADMIN_READ), AdminController.getDashboardStats);

// Users
router.get('/users', requirePermission(PERMISSIONS.ADMIN_READ, PERMISSIONS.ADMIN_MANAGE_USERS), AdminController.getUsers);
router.get('/users/:id', requirePermission(PERMISSIONS.ADMIN_READ, PERMISSIONS.ADMIN_MANAGE_USERS), AdminController.getUserById);
router.patch(
  '/users/:id',
  isCompanyAdmin,
  validate(updateUserSchema),
  auditLog('User'),
  AdminController.updateUser
);
router.patch('/users/:id/role', isCompanyAdmin, auditLog('TenantUser'), AdminController.changeUserRole);
router.patch('/users/:id/suspend', isCompanyAdmin, auditLog('TenantUser'), AdminController.suspendUser);
router.patch('/users/:id/activate', isCompanyAdmin, auditLog('TenantUser'), AdminController.activateUser);
router.delete('/users/:id', isCompanyAdmin, auditLog('TenantUser'), AdminController.removeUser);

// Roles
router.get('/roles', requirePermission(PERMISSIONS.ADMIN_READ), AdminController.getRoles);
router.post(
  '/roles',
  isCompanyAdmin,
  validate(createRoleSchema),
  auditLog('Role'),
  AdminController.createRole
);
router.patch(
  '/roles/:id',
  isCompanyAdmin,
  validate(updateRoleSchema),
  auditLog('Role'),
  AdminController.updateRole
);
router.delete('/roles/:id', isCompanyAdmin, auditLog('Role'), AdminController.deleteRole);

// Tenant Settings
router.get('/settings', requirePermission(PERMISSIONS.ADMIN_SETTINGS, PERMISSIONS.ADMIN_READ), AdminController.getTenantSettings);
router.patch(
  '/settings',
  isCompanyAdmin,
  validate(updateTenantSettingsSchema),
  auditLog('Tenant'),
  AdminController.updateTenantSettings
);

// Audit Logs
router.get('/audit-logs', requirePermission(PERMISSIONS.ADMIN_VIEW_AUDIT, PERMISSIONS.ADMIN_READ), AdminController.getAuditLogs);
router.get('/audit-logs/:id', requirePermission(PERMISSIONS.ADMIN_VIEW_AUDIT, PERMISSIONS.ADMIN_READ), AdminController.getAuditLogById);

export const adminRoutes = router;
