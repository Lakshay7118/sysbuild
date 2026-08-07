import { Router } from 'express';
import { SiteOperationsController } from './site-operations.controller';
import {
  authenticate,
  resolveTenant,
  verifyTenantMembership,
  requirePermission,
  requireEnabledModule,
  PERMISSIONS,
} from '../../shared/middlewares';

const router = Router();

router.use(authenticate, resolveTenant, verifyTenantMembership);
router.use(requireEnabledModule('site-operations'));

// Logs
router.get('/logs', requirePermission(PERMISSIONS.SITE_OPS_READ), SiteOperationsController.listLogs);
router.post('/logs', requirePermission(PERMISSIONS.SITE_OPS_CREATE, PERMISSIONS.SITE_OPS_WRITE), SiteOperationsController.createLog);
router.get('/logs/:id', requirePermission(PERMISSIONS.SITE_OPS_READ), SiteOperationsController.getLog);
router.patch('/logs/:id', requirePermission(PERMISSIONS.SITE_OPS_WRITE), SiteOperationsController.updateLog);

// Issues
router.get('/issues', requirePermission(PERMISSIONS.SITE_OPS_READ), SiteOperationsController.listIssues);
router.post('/issues', requirePermission(PERMISSIONS.SITE_OPS_CREATE, PERMISSIONS.SITE_OPS_WRITE), SiteOperationsController.createIssue);
router.get('/issues/:id', requirePermission(PERMISSIONS.SITE_OPS_READ), SiteOperationsController.getIssue);
router.patch('/issues/:id', requirePermission(PERMISSIONS.SITE_OPS_WRITE), SiteOperationsController.updateIssue);
router.patch('/issues/:id/resolve', requirePermission(PERMISSIONS.SITE_OPS_WRITE), SiteOperationsController.resolveIssue);

// Inspections
router.get('/inspections', requirePermission(PERMISSIONS.SITE_OPS_READ), SiteOperationsController.listInspections);
router.post('/inspections', requirePermission(PERMISSIONS.SITE_OPS_CREATE, PERMISSIONS.SITE_OPS_WRITE), SiteOperationsController.createInspection);
router.get('/inspections/:id', requirePermission(PERMISSIONS.SITE_OPS_READ), SiteOperationsController.getInspection);
router.patch('/inspections/:id', requirePermission(PERMISSIONS.SITE_OPS_WRITE), SiteOperationsController.updateInspection);
router.patch('/inspections/:id/complete', requirePermission(PERMISSIONS.SITE_OPS_WRITE), SiteOperationsController.completeInspection);

// Dashboard
router.get('/dashboard', requirePermission(PERMISSIONS.SITE_OPS_READ), SiteOperationsController.getDashboard);

export const siteOperationsRoutes = router;
