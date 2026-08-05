import { prisma } from '../../shared/database/prisma';
import { AppError } from '../../shared/utils/errors';
import { Prisma } from '@prisma/client';

export class InventoryService {
  // --- Warehouse ---
  static async listWarehouses(tenantId?: string) {
    const where: any = { isActive: true };
    if (tenantId) where.tenantId = tenantId;
    return prisma.warehouse.findMany({
      where,
      orderBy: { name: 'asc' },
    });
  }

  static async createWarehouse(tenantId: string | undefined, data: any) {
    let activeTenantId = tenantId;
    if (!activeTenantId) {
      const firstTenant = await prisma.tenant.findFirst();
      activeTenantId = firstTenant?.id || 'cms069w7q000lm0xcl3io4cgg';
    }

    return prisma.warehouse.create({
      data: {
        code: data.code || `WH-${Date.now()}`,
        name: data.name,
        location: data.location || null,
        tenantId: activeTenantId,
      },
    });
  }

  static async updateWarehouse(tenantId: string, id: string, data: any) {
    const warehouse = await prisma.warehouse.findFirst({ where: { id, tenantId } });
    if (!warehouse) throw AppError.notFound('Warehouse');

    return prisma.warehouse.update({
      where: { id },
      data,
    });
  }

  static async deactivateWarehouse(tenantId: string, id: string) {
    const warehouse = await prisma.warehouse.findFirst({ where: { id, tenantId } });
    if (!warehouse) throw AppError.notFound('Warehouse');

    return prisma.warehouse.update({
      where: { id },
      data: { isActive: false },
    });
  }

  // --- Items ---
  static async listItems(
    tenantId: string,
    filters: { category?: string; warehouseId?: string; search?: string },
    page: number = 1,
    limit: number = 10
  ) {
    const where: Prisma.InventoryItemWhereInput = { tenantId, deletedAt: null };

    if (filters.category) {
      where.category = filters.category;
    }
    if (filters.warehouseId) {
      where.warehouseId = filters.warehouseId;
    }
    if (filters.search) {
      where.OR = [
        { itemName: { contains: filters.search, mode: 'insensitive' } },
        { sku: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.inventoryItem.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { itemName: 'asc' },
        include: { warehouse: true },
      }),
      prisma.inventoryItem.count({ where }),
    ]);

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async getItemById(tenantId: string, id: string) {
    const item = await prisma.inventoryItem.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: {
        warehouse: true,
        stockMovements: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!item) {
      throw AppError.notFound('Item');
    }
    return item;
  }

  static async createItem(tenantId: string, data: any) {
    const warehouse = await prisma.warehouse.findFirst({
      where: { id: data.warehouseId, tenantId },
    });

    if (!warehouse) {
      throw AppError.badRequest('Invalid warehouse ID');
    }

    return prisma.$transaction(async (tx) => {
      const item = await tx.inventoryItem.create({
        data: { ...data, tenantId },
      });

      if (item.stockLevel > 0) {
        await tx.stockMovement.create({
          data: {
            tenantId,
            itemId: item.id,
            type: 'ADJUSTMENT',
            quantity: item.stockLevel,
            reference: 'Initial stock',
            notes: 'Manual Entry',
          },
        });
      }

      return item;
    });
  }

  static async updateItem(tenantId: string, id: string, data: any) {
    const item = await prisma.inventoryItem.findFirst({ where: { id, tenantId, deletedAt: null } });
    if (!item) throw AppError.notFound('Item');

    if (data.warehouseId) {
      const warehouse = await prisma.warehouse.findFirst({
        where: { id: data.warehouseId, tenantId },
      });
      if (!warehouse) {
        throw AppError.badRequest('Invalid warehouse ID');
      }
    }

    return prisma.inventoryItem.update({
      where: { id },
      data,
    });
  }

  static async deleteItem(tenantId: string, id: string) {
    const item = await prisma.inventoryItem.findFirst({ where: { id, tenantId, deletedAt: null } });
    if (!item) throw AppError.notFound('Item');

    return prisma.inventoryItem.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  static async getLowStockItems(tenantId: string) {
    const items = await prisma.inventoryItem.findMany({
      where: {
        tenantId,
        deletedAt: null,
      },
      include: { warehouse: true },
      orderBy: { itemName: 'asc' },
    });

    return items.filter((item) => item.stockLevel <= item.minStock);
  }

  // --- Movements ---
  static async listMovements(tenantId: string, page: number = 1, limit: number = 50) {
    const where = { tenantId };

    const [movements, total] = await Promise.all([
      prisma.stockMovement.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          item: {
            select: {
              itemName: true,
              unit: true,
              warehouse: { select: { name: true } },
            },
          },
        },
      }),
      prisma.stockMovement.count({ where }),
    ]);

    return {
      movements,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async createStockMovement(tenantId: string, data: any) {
    return prisma.$transaction(async (tx) => {
      const item = await tx.inventoryItem.findFirst({
        where: { id: data.itemId, tenantId, deletedAt: null },
      });

      if (!item) throw AppError.notFound('Item');

      let newStockLevel = item.stockLevel;

      if (data.type === 'IN') {
        newStockLevel += data.quantity;
      } else if (data.type === 'OUT' || data.type === 'TRANSFER') {
        newStockLevel -= data.quantity;
        if (newStockLevel < 0) {
          throw AppError.badRequest(`Insufficient stock for ${data.type} movement`);
        }
      } else if (data.type === 'ADJUSTMENT') {
        newStockLevel = data.quantity;
      }

      await tx.inventoryItem.update({
        where: { id: item.id },
        data: { stockLevel: newStockLevel },
      });

      return tx.stockMovement.create({
        data: {
          ...data,
          tenantId,
        },
      });
    });
  }

  static async getMovementHistory(tenantId: string, itemId: string, page: number = 1, limit: number = 10) {
    const where = { tenantId, itemId };

    const [movements, total] = await Promise.all([
      prisma.stockMovement.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.stockMovement.count({ where }),
    ]);

    return {
      movements,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // --- Dashboard ---
  static async getDashboardStats(tenantId: string) {
    const totalItems = await prisma.inventoryItem.count({
      where: { tenantId, deletedAt: null },
    });

    const allItems = await prisma.inventoryItem.findMany({
      where: { tenantId, deletedAt: null },
      select: { stockLevel: true, minStock: true, unitPrice: true },
    });

    const lowStockCount = allItems.filter((i) => i.stockLevel <= i.minStock).length;
    const totalInventoryValue = allItems.reduce(
      (sum, item) => sum + item.stockLevel * Number(item.unitPrice || 0),
      0
    );

    const movementsByType = await prisma.stockMovement.groupBy({
      by: ['type'],
      where: { tenantId },
      _count: { _all: true },
    });

    return {
      totalItems,
      lowStockCount,
      totalInventoryValue,
      movementsByType: movementsByType.map((m) => ({ type: m.type, count: m._count._all })),
    };
  }
}
