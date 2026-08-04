import { Request, Response, NextFunction } from 'express';
import { InventoryService } from './inventory.service';
import { sendSuccess, sendCreated, sendPaginated } from '../../shared/utils/response';
import {
  createWarehouseSchema,
  updateWarehouseSchema,
  createItemSchema,
  updateItemSchema,
  createStockMovementSchema,
} from './inventory.schema';

export class InventoryController {
  // Warehouses
  static async listWarehouses(req: Request, res: Response, next: NextFunction) {
    try {
      const warehouses = await InventoryService.listWarehouses(req.tenantId!);
      return sendSuccess(res, warehouses);
    } catch (error) {
      next(error);
    }
  }

  static async createWarehouse(req: Request, res: Response, next: NextFunction) {
    try {
      const data = req.body;
      const warehouse = await InventoryService.createWarehouse(req.tenantId!, data);
      return sendCreated(res, warehouse);
    } catch (error) {
      next(error);
    }
  }

  static async updateWarehouse(req: Request, res: Response, next: NextFunction) {
    try {
      const data = req.body;
      const warehouse = await InventoryService.updateWarehouse(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, warehouse);
    } catch (error) {
      next(error);
    }
  }

  // Items
  static async listItems(req: Request, res: Response, next: NextFunction) {
    try {
      const { category, warehouseId, search, page, limit } = req.query as any;
      const result = await InventoryService.listItems(
        req.tenantId!,
        { category, warehouseId, search },
        page ? parseInt(page, 10) : 1,
        limit ? parseInt(limit, 10) : 10
      );
      return sendPaginated(res, result.items, result.meta.total, result.meta.page, result.meta.limit);
    } catch (error) {
      next(error);
    }
  }

  static async getItemById(req: Request, res: Response, next: NextFunction) {
    try {
      const item = await InventoryService.getItemById(req.tenantId!, req.params.id as string);
      return sendSuccess(res, item);
    } catch (error) {
      next(error);
    }
  }

  static async createItem(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createItemSchema.parse(req.body);
      const item = await InventoryService.createItem(req.tenantId!, data);
      return sendCreated(res, item);
    } catch (error) {
      next(error);
    }
  }

  static async updateItem(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateItemSchema.parse(req.body);
      const item = await InventoryService.updateItem(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, item);
    } catch (error) {
      next(error);
    }
  }

  static async deleteItem(req: Request, res: Response, next: NextFunction) {
    try {
      await InventoryService.deleteItem(req.tenantId!, req.params.id as string);
      return sendSuccess(res, { message: 'Item deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  static async getLowStockItems(req: Request, res: Response, next: NextFunction) {
    try {
      const items = await InventoryService.getLowStockItems(req.tenantId!);
      return sendSuccess(res, items);
    } catch (error) {
      next(error);
    }
  }

  // Movements
  static async listMovements(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit } = req.query as any;
      const result = await InventoryService.listMovements(
        req.tenantId!,
        page ? parseInt(page, 10) : 1,
        limit ? parseInt(limit, 10) : 50
      );
      return sendPaginated(res, result.movements, result.meta.total, result.meta.page, result.meta.limit);
    } catch (error) {
      next(error);
    }
  }

  static async createStockMovement(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createStockMovementSchema.parse(req.body);
      const movement = await InventoryService.createStockMovement(req.tenantId!, data);
      return sendCreated(res, movement);
    } catch (error) {
      next(error);
    }
  }

  static async getMovementHistory(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit } = req.query as any;
      const result = await InventoryService.getMovementHistory(
        req.tenantId!,
        req.params.itemId as string,
        page ? parseInt(page, 10) : 1,
        limit ? parseInt(limit, 10) : 10
      );
      return sendPaginated(res, result.movements, result.meta.total, result.meta.page, result.meta.limit);
    } catch (error) {
      next(error);
    }
  }

  // Dashboard
  static async getDashboardStats(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await InventoryService.getDashboardStats(req.tenantId!);
      return sendSuccess(res, stats);
    } catch (error) {
      next(error);
    }
  }
}
