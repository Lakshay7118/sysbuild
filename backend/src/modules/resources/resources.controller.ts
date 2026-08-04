import { Request, Response } from 'express';
import { ResourcesService } from './resources.service';

export class ResourcesController {
  // Asset Endpoints
  static async listAssets(req: Request, res: Response) {
    const tenantId = (req as any).tenantId;
    const { category, status, search } = req.query;
    const assets = await ResourcesService.listAssets(tenantId, {
      category: typeof category === 'string' ? category : undefined,
      status: typeof status === 'string' ? status : undefined,
      search: typeof search === 'string' ? search : undefined,
    });
    res.json({ success: true, data: assets });
  }

  static async createAsset(req: Request, res: Response) {
    const tenantId = (req as any).tenantId;
    const asset = await ResourcesService.createAsset(tenantId, req.body);
    res.status(201).json({ success: true, data: asset });
  }

  static async updateAsset(req: Request, res: Response) {
    const tenantId = (req as any).tenantId;
    const id = req.params.id as string;
    const asset = await ResourcesService.updateAsset(tenantId, id, req.body);
    res.json({ success: true, data: asset });
  }

  static async deleteAsset(req: Request, res: Response) {
    const tenantId = (req as any).tenantId;
    const id = req.params.id as string;
    await ResourcesService.deleteAsset(tenantId, id);
    res.json({ success: true, message: 'Asset deleted successfully' });
  }

  // Fleet Endpoints
  static async listFleet(req: Request, res: Response) {
    const tenantId = (req as any).tenantId;
    const fleet = await ResourcesService.listFleet(tenantId);
    res.json({ success: true, data: fleet });
  }

  static async createFleet(req: Request, res: Response) {
    const tenantId = (req as any).tenantId;
    const vehicle = await ResourcesService.createFleet(tenantId, req.body);
    res.status(201).json({ success: true, data: vehicle });
  }

  static async updateFleet(req: Request, res: Response) {
    const tenantId = (req as any).tenantId;
    const id = req.params.id as string;
    const vehicle = await ResourcesService.updateFleet(tenantId, id, req.body);
    res.json({ success: true, data: vehicle });
  }

  // Machinery Endpoints
  static async listMachinery(req: Request, res: Response) {
    const tenantId = (req as any).tenantId;
    const machinery = await ResourcesService.listMachinery(tenantId);
    res.json({ success: true, data: machinery });
  }

  static async createMachinery(req: Request, res: Response) {
    const tenantId = (req as any).tenantId;
    const machinery = await ResourcesService.createMachinery(tenantId, req.body);
    res.status(201).json({ success: true, data: machinery });
  }

  static async updateMachinery(req: Request, res: Response) {
    const tenantId = (req as any).tenantId;
    const id = req.params.id as string;
    const machinery = await ResourcesService.updateMachinery(tenantId, id, req.body);
    res.json({ success: true, data: machinery });
  }

  // Allocation Endpoints
  static async listAllocations(req: Request, res: Response) {
    const tenantId = (req as any).tenantId;
    const allocations = await ResourcesService.listAllocations(tenantId);
    res.json({ success: true, data: allocations });
  }

  static async createAllocation(req: Request, res: Response) {
    const tenantId = (req as any).tenantId;
    const allocation = await ResourcesService.createAllocation(tenantId, {
      ...req.body,
      allocatedBy: req.body.allocatedBy || (req as any).user?.id,
    });
    res.status(201).json({ success: true, data: allocation });
  }

  static async updateAllocation(req: Request, res: Response) {
    const tenantId = (req as any).tenantId;
    const id = req.params.id as string;
    const allocation = await ResourcesService.updateAllocation(tenantId, id, req.body);
    res.json({ success: true, data: allocation });
  }

  // Fuel Log Endpoints
  static async listFuelLogs(req: Request, res: Response) {
    const tenantId = (req as any).tenantId;
    const logs = await ResourcesService.listFuelLogs(tenantId);
    res.json({ success: true, data: logs });
  }

  static async createFuelLog(req: Request, res: Response) {
    const tenantId = (req as any).tenantId;
    const log = await ResourcesService.createFuelLog(tenantId, req.body);
    res.status(201).json({ success: true, data: log });
  }

  static async deleteFuelLog(req: Request, res: Response) {
    const tenantId = (req as any).tenantId;
    await ResourcesService.deleteFuelLog(tenantId, req.params.id as string);
    res.json({ success: true, message: 'Fuel log deleted successfully' });
  }

  // Work Order Endpoints
  static async listWorkOrders(req: Request, res: Response) {
    const tenantId = (req as any).tenantId;
    const orders = await ResourcesService.listWorkOrders(tenantId);
    res.json({ success: true, data: orders });
  }

  static async createWorkOrder(req: Request, res: Response) {
    const tenantId = (req as any).tenantId;
    const order = await ResourcesService.createWorkOrder(tenantId, req.body);
    res.status(201).json({ success: true, data: order });
  }

  static async updateWorkOrder(req: Request, res: Response) {
    const tenantId = (req as any).tenantId;
    const id = req.params.id as string;
    const order = await ResourcesService.updateWorkOrder(tenantId, id, req.body);
    res.json({ success: true, data: order });
  }
}
