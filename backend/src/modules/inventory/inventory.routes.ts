import { Router } from 'express';
import { InventoryController } from './inventory.controller';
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
  createWarehouseSchema,
  updateWarehouseSchema,
  createItemSchema,
  updateItemSchema,
  createStockMovementSchema,
} from './inventory.schema';

const router = Router();

router.use(authenticate, resolveTenant, verifyTenantMembership);

// Dashboard
router.get('/dashboard', requirePermission(PERMISSIONS.INVENTORY_READ), InventoryController.getDashboardStats);

// Warehouses
router.get('/warehouses', requirePermission(PERMISSIONS.INVENTORY_READ), InventoryController.listWarehouses);
router.post(
  '/warehouses',
  requirePermission(PERMISSIONS.INVENTORY_WRITE),
  validate(createWarehouseSchema),
  auditLog('Warehouse'),
  InventoryController.createWarehouse
);
router.patch(
  '/warehouses/:id',
  requirePermission(PERMISSIONS.INVENTORY_WRITE),
  validate(updateWarehouseSchema),
  auditLog('Warehouse'),
  InventoryController.updateWarehouse
);

// Items (Low stock must be before /:id)
router.get('/items/low-stock', requirePermission(PERMISSIONS.INVENTORY_READ), InventoryController.getLowStockItems);
router.get('/items', requirePermission(PERMISSIONS.INVENTORY_READ), InventoryController.listItems);
router.post(
  '/items',
  requirePermission(PERMISSIONS.INVENTORY_WRITE),
  validate(createItemSchema),
  auditLog('InventoryItem'),
  InventoryController.createItem
);
router.get('/items/:id', requirePermission(PERMISSIONS.INVENTORY_READ), InventoryController.getItemById);
router.patch(
  '/items/:id',
  requirePermission(PERMISSIONS.INVENTORY_WRITE),
  validate(updateItemSchema),
  auditLog('InventoryItem'),
  InventoryController.updateItem
);
router.delete(
  '/items/:id',
  requirePermission(PERMISSIONS.INVENTORY_DELETE),
  auditLog('InventoryItem'),
  InventoryController.deleteItem
);

// Movements
router.get('/movements', requirePermission(PERMISSIONS.INVENTORY_READ), InventoryController.listMovements);
router.post(
  '/movements',
  requirePermission(PERMISSIONS.INVENTORY_WRITE),
  validate(createStockMovementSchema),
  auditLog('StockMovement'),
  InventoryController.createStockMovement
);
router.get('/items/:itemId/movements', requirePermission(PERMISSIONS.INVENTORY_READ), InventoryController.getMovementHistory);

export const inventoryRoutes = router;
