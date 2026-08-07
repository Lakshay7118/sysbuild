
import { Router } from 'express';
import { AdminController } from './admin.controller';
import {
  authenticate,
  resolveTenant,
  verifyTenantMembership,
  requirePermission,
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

// Dashboard
router.get('/dashboard', requirePermission(PERMISSIONS.ADMIN_READ), AdminController.getDashboardStats);

// Users
router.get('/users', requirePermission(PERMISSIONS.ADMIN_READ, PERMISSIONS.ADMIN_MANAGE_USERS), AdminController.getUsers);
router.get('/users/:id', requirePermission(PERMISSIONS.ADMIN_READ, PERMISSIONS.ADMIN_MANAGE_USERS), AdminController.getUserById);
router.patch(
  '/users/:id',
  requirePermission(PERMISSIONS.ADMIN_MANAGE_USERS),
  validate(updateUserSchema),
  auditLog('User'),
  AdminController.updateUser
);
router.patch('/users/:id/role', requirePermission(PERMISSIONS.ADMIN_MANAGE_USERS), auditLog('TenantUser'), AdminController.changeUserRole);
router.patch('/users/:id/suspend', requirePermission(PERMISSIONS.ADMIN_MANAGE_USERS), auditLog('TenantUser'), AdminController.suspendUser);
router.patch('/users/:id/activate', requirePermission(PERMISSIONS.ADMIN_MANAGE_USERS), auditLog('TenantUser'), AdminController.activateUser);
router.delete('/users/:id', requirePermission(PERMISSIONS.ADMIN_MANAGE_USERS), auditLog('TenantUser'), AdminController.removeUser);

// Roles
router.get('/roles', requirePermission(PERMISSIONS.ADMIN_READ), AdminController.getRoles);
router.post(
  '/roles',
  requirePermission(PERMISSIONS.ADMIN_MANAGE_ROLES),
  validate(createRoleSchema),
  auditLog('Role'),
  AdminController.createRole
);
router.patch(
  '/roles/:id',
  requirePermission(PERMISSIONS.ADMIN_MANAGE_ROLES),
  validate(updateRoleSchema),
  auditLog('Role'),
  AdminController.updateRole
);
router.delete('/roles/:id', requirePermission(PERMISSIONS.ADMIN_MANAGE_ROLES), auditLog('Role'), AdminController.deleteRole);

// Tenant Settings
router.get('/settings', requirePermission(PERMISSIONS.ADMIN_SETTINGS, PERMISSIONS.ADMIN_READ), AdminController.getTenantSettings);
router.patch(
  '/settings',
  requirePermission(PERMISSIONS.ADMIN_SETTINGS),
  validate(updateTenantSettingsSchema),
  auditLog('Tenant'),
  AdminController.updateTenantSettings
);

// Audit Logs
router.get('/audit-logs', requirePermission(PERMISSIONS.ADMIN_VIEW_AUDIT, PERMISSIONS.ADMIN_READ), AdminController.getAuditLogs);
router.get('/audit-logs/:id', requirePermission(PERMISSIONS.ADMIN_VIEW_AUDIT, PERMISSIONS.ADMIN_READ), AdminController.getAuditLogById);

export const adminRoutes = router;
