import { Router } from 'express';
import { ResourcesController } from './resources.controller';
import {
  authenticate,
  resolveTenant,
  verifyTenantMembership,
  requireEnabledModule,
  validate,
  auditLog,
} from '../../shared/middlewares';
import {
  createAssetSchema,
  updateAssetSchema,
  createFleetSchema,
  updateFleetSchema,
  createMachinerySchema,
  updateMachinerySchema,
  createAllocationSchema,
  updateAllocationSchema,
  createFuelLogSchema,
  createWorkOrderSchema,
  updateWorkOrderSchema,
} from './resources.schema';

const router = Router();

router.use(authenticate, resolveTenant, verifyTenantMembership);
router.use(requireEnabledModule('resources'));

// Asset Routes
router.get('/assets', ResourcesController.listAssets);
router.post('/assets', validate(createAssetSchema), auditLog('Asset'), ResourcesController.createAsset);
router.patch('/assets/:id', validate(updateAssetSchema), auditLog('Asset'), ResourcesController.updateAsset);
router.delete('/assets/:id', auditLog('Asset'), ResourcesController.deleteAsset);

// Fleet Routes
router.get('/fleet', ResourcesController.listFleet);
router.post('/fleet', validate(createFleetSchema), auditLog('Fleet'), ResourcesController.createFleet);
router.patch('/fleet/:id', validate(updateFleetSchema), auditLog('Fleet'), ResourcesController.updateFleet);

// Machinery Routes
router.get('/machinery', ResourcesController.listMachinery);
router.post('/machinery', validate(createMachinerySchema), auditLog('Machinery'), ResourcesController.createMachinery);
router.patch('/machinery/:id', validate(updateMachinerySchema), auditLog('Machinery'), ResourcesController.updateMachinery);

// Allocation Routes
router.get('/allocations', ResourcesController.listAllocations);
router.post('/allocations', validate(createAllocationSchema), auditLog('Allocation'), ResourcesController.createAllocation);
router.patch('/allocations/:id', validate(updateAllocationSchema), auditLog('Allocation'), ResourcesController.updateAllocation);

// Fuel Log Routes
router.get('/fuel-logs', ResourcesController.listFuelLogs);
router.post('/fuel-logs', validate(createFuelLogSchema), auditLog('FuelLog'), ResourcesController.createFuelLog);
router.delete('/fuel-logs/:id', auditLog('FuelLog'), ResourcesController.deleteFuelLog);

// Work Order Routes
router.get('/work-orders', ResourcesController.listWorkOrders);
router.post('/work-orders', validate(createWorkOrderSchema), auditLog('WorkOrder'), ResourcesController.createWorkOrder);
router.patch('/work-orders/:id', validate(updateWorkOrderSchema), auditLog('WorkOrder'), ResourcesController.updateWorkOrder);

export { router as resourcesRoutes };
