import { prisma } from '../../shared/database/prisma';
import { AppError } from '../../shared/utils/errors';

export class ResourcesService {
  private static async ensureAsset(tenantId: string, assetId: string) {
    const asset = await prisma.corporateAsset.findFirst({ where: { id: assetId, tenantId } });
    if (!asset) throw new AppError('NOT_FOUND', 'Asset not found', 404);
    return asset;
  }

  private static async ensureProject(tenantId: string, projectId?: string) {
    if (!projectId) return null;
    const project = await prisma.project.findFirst({ where: { id: projectId, tenantId, deletedAt: null } });
    if (!project) throw new AppError('NOT_FOUND', 'Project not found', 404);
    return project;
  }

  // ─── CORPORATE ASSETS ────────────────────────────────────────────────────────
  static async listAssets(tenantId: string, options: { category?: string; status?: string; search?: string }) {
    const { category, status, search } = options;
    const where: any = {
      tenantId,
      ...(category ? { category: category as any } : {}),
      ...(status ? { status: status as any } : {}),
      ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
    };

    return prisma.corporateAsset.findMany({
      where,
      include: {
        fleetVehicle: true,
        heavyMachinery: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async createAsset(tenantId: string, data: any) {
    return prisma.corporateAsset.create({
      data: {
        tenantId,
        name: data.name,
        serialNumber: data.serialNumber,
        category: data.category || 'ASSET',
        purchaseDate: new Date(data.purchaseDate),
        acquisitionCost: data.acquisitionCost,
        warrantyMonths: data.warrantyMonths ?? 12,
        depreciationRate: data.depreciationRate ?? 10,
        status: data.status || 'AVAILABLE',
        notes: data.notes,
      },
    });
  }

  static async updateAsset(tenantId: string, id: string, data: any) {
    const asset = await prisma.corporateAsset.findFirst({ where: { id, tenantId } });
    if (!asset) throw new AppError('NOT_FOUND', 'Asset not found', 404);

    return prisma.corporateAsset.update({
      where: { id },
      data: {
        ...data,
        ...(data.purchaseDate ? { purchaseDate: new Date(data.purchaseDate) } : {}),
      },
    });
  }

  static async deleteAsset(tenantId: string, id: string) {
    const asset = await prisma.corporateAsset.findFirst({ where: { id, tenantId } });
    if (!asset) throw new AppError('NOT_FOUND', 'Asset not found', 404);

    return prisma.corporateAsset.delete({ where: { id } });
  }

  // ─── FLEET VEHICLES ──────────────────────────────────────────────────────────
  static async listFleet(tenantId: string) {
    return prisma.fleetVehicle.findMany({
      where: { tenantId },
      include: {
        asset: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async createFleet(tenantId: string, data: any) {
    let assetId = data.assetId;

    if (assetId) {
      await ResourcesService.ensureAsset(tenantId, assetId);
    }

    if (!assetId) {
      const asset = await prisma.corporateAsset.create({
        data: {
          tenantId,
          name: data.name,
          serialNumber: data.serialNumber,
          category: 'FLEET',
          purchaseDate: new Date(),
          acquisitionCost: data.acquisitionCost || 20000,
          status: 'AVAILABLE',
        },
      });
      assetId = asset.id;
    }

    return prisma.fleetVehicle.create({
      data: {
        tenantId,
        assetId,
        licensePlate: data.licensePlate,
        gpsCoordinates: data.gpsCoordinates || undefined,
        driverName: data.driverName || undefined,
        insurancePolicy: data.insurancePolicy,
        insuranceExpiry: data.insuranceExpiry ? new Date(data.insuranceExpiry) : undefined,
        odometerKm: data.odometerKm ?? 0,
        nextServiceKm: data.nextServiceKm,
      },
      include: { asset: true },
    });
  }

  static async updateFleet(tenantId: string, id: string, data: any) {
    const vehicle = await prisma.fleetVehicle.findFirst({ where: { id, tenantId } });
    if (!vehicle) throw new AppError('NOT_FOUND', 'Fleet vehicle not found', 404);

    if (data.status) {
      await prisma.corporateAsset.update({
        where: { id: vehicle.assetId },
        data: { status: data.status },
      });
    }

    return prisma.fleetVehicle.update({
      where: { id },
      data: {
        licensePlate: data.licensePlate,
        gpsCoordinates: data.gpsCoordinates,
        driverName: data.driverName,
        insurancePolicy: data.insurancePolicy,
        insuranceExpiry: data.insuranceExpiry ? new Date(data.insuranceExpiry) : undefined,
        odometerKm: data.odometerKm,
        nextServiceKm: data.nextServiceKm,
      },
      include: { asset: true },
    });
  }

  // ─── HEAVY MACHINERY ─────────────────────────────────────────────────────────
  static async listMachinery(tenantId: string) {
    return prisma.heavyMachinery.findMany({
      where: { tenantId },
      include: {
        asset: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async createMachinery(tenantId: string, data: any) {
    let assetId = data.assetId;

    if (assetId) {
      await ResourcesService.ensureAsset(tenantId, assetId);
    }

    if (!assetId) {
      const asset = await prisma.corporateAsset.create({
        data: {
          tenantId,
          name: data.name,
          serialNumber: data.serialNumber,
          category: 'MACHINERY',
          purchaseDate: new Date(),
          acquisitionCost: data.acquisitionCost || 50000,
          status: data.status || 'AVAILABLE',
        },
      });
      assetId = asset.id;
    }

    return prisma.heavyMachinery.create({
      data: {
        tenantId,
        assetId,
        operatorName: data.operatorName || undefined,
        runningHours: data.runningHours ?? 0,
        fuelLevelPercent: data.fuelLevelPercent ?? 100,
        lastServiceDate: data.lastServiceDate ? new Date(data.lastServiceDate) : undefined,
        nextServiceDate: data.nextServiceDate ? new Date(data.nextServiceDate) : undefined,
      },
      include: { asset: true },
    });
  }

  static async updateMachinery(tenantId: string, id: string, data: any) {
    const item = await prisma.heavyMachinery.findFirst({ where: { id, tenantId } });
    if (!item) throw new AppError('NOT_FOUND', 'Machinery not found', 404);

    if (data.status) {
      await prisma.corporateAsset.update({
        where: { id: item.assetId },
        data: { status: data.status },
      });
    }

    return prisma.heavyMachinery.update({
      where: { id },
      data: {
        operatorName: data.operatorName,
        runningHours: data.runningHours,
        fuelLevelPercent: data.fuelLevelPercent,
        lastServiceDate: data.lastServiceDate ? new Date(data.lastServiceDate) : undefined,
        nextServiceDate: data.nextServiceDate ? new Date(data.nextServiceDate) : undefined,
      },
      include: { asset: true },
    });
  }

  // ─── RESOURCE ALLOCATIONS ──────────────────────────────────────────────────
  static async listAllocations(tenantId: string) {
    return prisma.resourceAllocation.findMany({
      where: { tenantId },
      include: {
        asset: true,
        project: {
          select: { id: true, name: true, code: true },
        },
      },
      orderBy: { startDate: 'desc' },
    });
  }

  static async createAllocation(tenantId: string, data: any) {
    await ResourcesService.ensureAsset(tenantId, data.assetId);
    await ResourcesService.ensureProject(tenantId, data.projectId);

    const startDate = new Date(data.startDate);
    const endDate = data.endDate ? new Date(data.endDate) : null;
    const overlap = await prisma.resourceAllocation.findFirst({
      where: {
        tenantId,
        assetId: data.assetId,
        status: { in: ['SCHEDULED', 'ACTIVE'] },
        startDate: { lte: endDate || new Date('9999-12-31') },
        OR: [
          { endDate: null },
          { endDate: { gte: startDate } },
        ],
      },
    });

    if (overlap) {
      throw new AppError('CONFLICT', 'Asset already has an active or scheduled allocation in this date range', 409);
    }

    const status = startDate.getTime() > Date.now() ? 'SCHEDULED' : 'ACTIVE';
    const allocation = await prisma.resourceAllocation.create({
      data: {
        tenantId,
        assetId: data.assetId,
        projectId: data.projectId,
        allocatedBy: data.allocatedBy,
        startDate,
        endDate: endDate || undefined,
        notes: data.notes,
        status,
      },
      include: { asset: true, project: true },
    });

    // Only active allocations consume an asset immediately.
    await prisma.corporateAsset.update({
      where: { id: data.assetId },
      data: { status: status === 'ACTIVE' ? 'IN_USE' : 'AVAILABLE' },
    });

    return allocation;
  }

  static async updateAllocation(tenantId: string, id: string, data: any) {
    const alloc = await prisma.resourceAllocation.findFirst({ where: { id, tenantId } });
    if (!alloc) throw new AppError('NOT_FOUND', 'Allocation record not found', 404);

    const updated = await prisma.resourceAllocation.update({
      where: { id },
      data: {
        status: data.status,
        notes: data.notes,
        endDate: data.endDate ? new Date(data.endDate) : undefined,
      },
      include: { asset: true, project: true },
    });

    if (data.status === 'COMPLETED' || data.status === 'CANCELLED' || data.status === 'SCHEDULED') {
      await prisma.corporateAsset.update({
        where: { id: alloc.assetId },
        data: { status: 'AVAILABLE' },
      });
    } else if (data.status === 'ACTIVE') {
      await prisma.corporateAsset.update({
        where: { id: alloc.assetId },
        data: { status: 'IN_USE' },
      });
    }

    return updated;
  }

  // ─── FUEL LOGS ───────────────────────────────────────────────────────────────
  static async listFuelLogs(tenantId: string) {
    return prisma.fuelLog.findMany({
      where: { tenantId },
      include: {
        asset: true,
        project: { select: { id: true, name: true } },
      },
      orderBy: { logDate: 'desc' },
    });
  }

  static async createFuelLog(tenantId: string, data: any) {
    await ResourcesService.ensureAsset(tenantId, data.assetId);
    await ResourcesService.ensureProject(tenantId, data.projectId);

    const totalCost = Number(data.fuelLiters) * Number(data.costPerLiter);

    return prisma.fuelLog.create({
      data: {
        tenantId,
        assetId: data.assetId,
        projectId: data.projectId,
        loggedBy: data.loggedBy,
        logDate: data.logDate ? new Date(data.logDate) : new Date(),
        fuelLiters: data.fuelLiters,
        costPerLiter: data.costPerLiter,
        totalCost,
        odometerOrHours: data.odometerOrHours,
        notes: data.notes,
      },
      include: { asset: true, project: true },
    });
  }

  static async deleteFuelLog(tenantId: string, id: string) {
    const log = await prisma.fuelLog.findFirst({ where: { id, tenantId } });
    if (!log) throw new AppError('NOT_FOUND', 'Fuel log not found', 404);
    return prisma.fuelLog.delete({ where: { id } });
  }

  // ─── WORK ORDERS (MAINTENANCE) ───────────────────────────────────────────────
  static async listWorkOrders(tenantId: string) {
    return prisma.workOrder.findMany({
      where: { tenantId },
      include: {
        asset: true,
      },
      orderBy: { scheduledDate: 'desc' },
    });
  }

  static async createWorkOrder(tenantId: string, data: any) {
    await ResourcesService.ensureAsset(tenantId, data.assetId);

    const workOrder = await prisma.workOrder.create({
      data: {
        tenantId,
        assetId: data.assetId,
        workOrderNumber: data.workOrderNumber || `WO-${new Date().getUTCFullYear()}-${Date.now()}`,
        title: data.title,
        description: data.description,
        serviceType: data.serviceType || 'PREVENTIVE',
        priority: data.priority || 'MEDIUM',
        cost: data.cost ?? 0,
        scheduledDate: new Date(data.scheduledDate),
        assignedTo: data.assignedTo,
        status: 'PENDING',
      },
      include: { asset: true },
    });

    // Update asset status to MAINTENANCE
    await prisma.corporateAsset.update({
      where: { id: data.assetId },
      data: { status: 'MAINTENANCE' },
    });

    return workOrder;
  }

  static async updateWorkOrder(tenantId: string, id: string, data: any) {
    const wo = await prisma.workOrder.findFirst({ where: { id, tenantId } });
    if (!wo) throw new AppError('NOT_FOUND', 'Work order not found', 404);

    const updated = await prisma.workOrder.update({
      where: { id },
      data: {
        title: data.title,
        description: data.description,
        status: data.status,
        cost: data.cost,
        completedDate: data.completedDate ? new Date(data.completedDate) : undefined,
        assignedTo: data.assignedTo,
      },
      include: { asset: true },
    });

    if (data.status === 'COMPLETED' || data.status === 'CANCELLED') {
      await prisma.corporateAsset.update({
        where: { id: wo.assetId },
        data: { status: 'AVAILABLE' },
      });
    }

    return updated;
  }
}
