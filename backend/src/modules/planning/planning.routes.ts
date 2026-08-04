import { Router } from 'express';
import { PlanningController } from './planning.controller';
import {
  authenticate,
  resolveTenant,
  verifyTenantMembership,
  requirePermission,
  PERMISSIONS,
} from '../../shared/middlewares';

const router = Router();

router.use(authenticate, resolveTenant, verifyTenantMembership);

router.get('/tasks', requirePermission(PERMISSIONS.PLANNING_READ), PlanningController.listTasks);
router.post('/tasks', requirePermission(PERMISSIONS.PLANNING_WRITE), PlanningController.createTask);
router.get('/tasks/:id', requirePermission(PERMISSIONS.PLANNING_READ), PlanningController.getTask);
router.patch('/tasks/:id', requirePermission(PERMISSIONS.PLANNING_WRITE), PlanningController.updateTask);
router.delete('/tasks/:id', requirePermission(PERMISSIONS.PLANNING_WRITE), PlanningController.deleteTask);

router.get('/gantt/:projectId', requirePermission(PERMISSIONS.PLANNING_READ), PlanningController.getGanttData);

export const planningRoutes = router;
