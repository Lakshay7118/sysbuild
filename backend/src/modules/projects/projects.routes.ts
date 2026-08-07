import { Router } from 'express';
import { ProjectsController } from './projects.controller';
import {
  authenticate,
  optionalAuth,
  resolveTenant,
  verifyTenantMembership,
  requirePermission,
  requireEnabledModule,
  PERMISSIONS,
  validate,
  auditLog,
} from '../../shared/middlewares';
import {
  createProjectSchema,
  updateProjectSchema,
  createMilestoneSchema,
  updateMilestoneSchema,
  createTaskSchema,
  updateTaskSchema,
  addMemberSchema,
  createBoqItemSchema,
  updateBoqItemSchema,
  upsertProjectEstimationSchema,
  createTenderSchema,
  updateTenderSchema,
} from './projects.schema';

const router = Router();

router.use(optionalAuth, resolveTenant);
router.use(requireEnabledModule('projects'));

// Dashboard
router.get('/dashboard/stats', requirePermission(PERMISSIONS.PROJECTS_READ), ProjectsController.getDashboardStats);

// Projects CRUD
router.get('/', requirePermission(PERMISSIONS.PROJECTS_READ), ProjectsController.list);
router.get('/:id', requirePermission(PERMISSIONS.PROJECTS_READ), ProjectsController.getById);
router.post(
  '/',
  requirePermission(PERMISSIONS.PROJECTS_CREATE),
  validate(createProjectSchema),
  auditLog('Project'),
  ProjectsController.create
);
router.patch(
  '/:id',
  requirePermission(PERMISSIONS.PROJECTS_UPDATE),
  validate(updateProjectSchema),
  auditLog('Project'),
  ProjectsController.update
);
router.delete(
  '/:id',
  requirePermission(PERMISSIONS.PROJECTS_DELETE),
  auditLog('Project'),
  ProjectsController.delete
);

// Milestones
router.get('/:projectId/milestones', requirePermission(PERMISSIONS.PROJECTS_READ), ProjectsController.listMilestones);
router.post(
  '/:projectId/milestones',
  requirePermission(PERMISSIONS.PROJECTS_WRITE),
  validate(createMilestoneSchema),
  auditLog('ProjectMilestone'),
  ProjectsController.createMilestone
);
router.patch(
  '/milestones/:id',
  requirePermission(PERMISSIONS.PROJECTS_WRITE),
  validate(updateMilestoneSchema),
  auditLog('ProjectMilestone'),
  ProjectsController.updateMilestone
);
router.post(
  '/milestones/:id/complete',
  requirePermission(PERMISSIONS.PROJECTS_WRITE),
  auditLog('ProjectMilestone'),
  ProjectsController.completeMilestone
);

// Tasks
router.get('/:projectId/tasks', requirePermission(PERMISSIONS.PROJECTS_READ), ProjectsController.listTasks);
router.post(
  '/:projectId/tasks',
  requirePermission(PERMISSIONS.PROJECTS_WRITE),
  validate(createTaskSchema),
  auditLog('ProjectTask'),
  ProjectsController.createTask
);
router.patch(
  '/tasks/:id',
  requirePermission(PERMISSIONS.PROJECTS_WRITE),
  validate(updateTaskSchema),
  auditLog('ProjectTask'),
  ProjectsController.updateTask
);
router.delete(
  '/tasks/:id',
  requirePermission(PERMISSIONS.PROJECTS_DELETE),
  auditLog('ProjectTask'),
  ProjectsController.deleteTask
);

// Members
router.get('/:projectId/members', requirePermission(PERMISSIONS.PROJECTS_READ), ProjectsController.listMembers);
router.post(
  '/:projectId/members',
  requirePermission(PERMISSIONS.PROJECTS_WRITE),
  validate(addMemberSchema),
  auditLog('ProjectMember'),
  ProjectsController.addMember
);
router.delete(
  '/:projectId/members/:userId',
  requirePermission(PERMISSIONS.PROJECTS_WRITE),
  auditLog('ProjectMember'),
  ProjectsController.removeMember
);

// BOQ
router.get('/:projectId/boq', requirePermission(PERMISSIONS.PROJECTS_READ), ProjectsController.listBoq);
router.post(
  '/:projectId/boq',
  requirePermission(PERMISSIONS.PROJECTS_WRITE),
  validate(createBoqItemSchema),
  auditLog('BoqItem'),
  ProjectsController.createBoq
);
router.patch(
  '/boq/:id',
  requirePermission(PERMISSIONS.PROJECTS_WRITE),
  validate(updateBoqItemSchema),
  auditLog('BoqItem'),
  ProjectsController.updateBoq
);
router.delete(
  '/boq/:id',
  requirePermission(PERMISSIONS.PROJECTS_DELETE),
  auditLog('BoqItem'),
  ProjectsController.deleteBoq
);
router.post(
  '/boq/:id/approve',
  requirePermission(PERMISSIONS.PROJECTS_WRITE),
  auditLog('BoqItem'),
  ProjectsController.approveBoq
);
router.post(
  '/boq/:id/reject',
  requirePermission(PERMISSIONS.PROJECTS_WRITE),
  auditLog('BoqItem'),
  ProjectsController.rejectBoq
);

// Estimation
router.get('/:projectId/estimation', requirePermission(PERMISSIONS.PROJECTS_READ), ProjectsController.getEstimation);
router.put(
  '/:projectId/estimation',
  requirePermission(PERMISSIONS.PROJECTS_WRITE),
  validate(upsertProjectEstimationSchema),
  auditLog('ProjectEstimation'),
  ProjectsController.upsertEstimation
);

// Tenders
router.get('/:projectId/tenders', requirePermission(PERMISSIONS.PROJECTS_READ), ProjectsController.listTenders);
router.post(
  '/:projectId/tenders',
  requirePermission(PERMISSIONS.PROJECTS_WRITE),
  validate(createTenderSchema),
  auditLog('ProjectTender'),
  ProjectsController.createTender
);
router.patch(
  '/tenders/:id',
  requirePermission(PERMISSIONS.PROJECTS_WRITE),
  validate(updateTenderSchema),
  auditLog('ProjectTender'),
  ProjectsController.updateTender
);

export const projectsRoutes = router;
