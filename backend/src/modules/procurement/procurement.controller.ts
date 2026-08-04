import { Request, Response, NextFunction } from 'express';
import { ProcurementService } from './procurement.service';
import { sendSuccess, sendCreated, sendPaginated } from '../../shared/utils/response';
import {
  createVendorSchema,
  updateVendorSchema,
  createPurchaseRequestSchema,
  createPurchaseOrderSchema,
  updatePurchaseOrderSchema,
  createGoodsReceiptSchema,
  createVendorBillSchema,
  createMaterialReturnSchema,
  updateMaterialReturnSchema,
  createSupplierQuoteSchema,
  awardSupplierQuoteSchema,
  createWarehouseBinSchema,
  createWarehouseTransferSchema,
  updateWarehouseTransferSchema,
} from './procurement.schema';

export class ProcurementController {
  // Vendors
  static async listVendors(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit, category, search } = req.query;
      const result = await ProcurementService.listVendors(req.tenantId!, {
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        category: category as string,
        search: search as string,
      });
      return sendPaginated(res, result.data, result.meta.total, result.meta.page, result.meta.limit);
    } catch (error) {
      next(error);
    }
  }

  static async getVendorById(req: Request, res: Response, next: NextFunction) {
    try {
      const vendor = await ProcurementService.getVendorById(req.tenantId!, req.params.id as string);
      return sendSuccess(res, vendor);
    } catch (error) {
      next(error);
    }
  }

  static async createVendor(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createVendorSchema.parse(req.body);
      const vendor = await ProcurementService.createVendor(req.tenantId!, data);
      return sendCreated(res, vendor);
    } catch (error) {
      next(error);
    }
  }

  static async updateVendor(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateVendorSchema.parse(req.body);
      const vendor = await ProcurementService.updateVendor(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, vendor);
    } catch (error) {
      next(error);
    }
  }

  static async deleteVendor(req: Request, res: Response, next: NextFunction) {
    try {
      await ProcurementService.deleteVendor(req.tenantId!, req.params.id as string);
      return sendSuccess(res, { message: 'Vendor deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  // Purchase Requests
  static async listPurchaseRequests(req: Request, res: Response, next: NextFunction) {
    try {
      const { status, projectId } = req.query;
      const requests = await ProcurementService.listPurchaseRequests(req.tenantId!, {
        status: status as string,
        projectId: projectId as string,
      });
      return sendSuccess(res, requests);
    } catch (error) {
      next(error);
    }
  }

  static async createPurchaseRequest(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createPurchaseRequestSchema.parse(req.body);
      const request = await ProcurementService.createPurchaseRequest(req.tenantId!, req.user!.userId, data);
      return sendCreated(res, request);
    } catch (error) {
      next(error);
    }
  }

  static async updatePurchaseRequestStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { status } = req.body;
      const request = await ProcurementService.updatePurchaseRequestStatus(req.tenantId!, req.params.id as string, status);
      return sendSuccess(res, request);
    } catch (error) {
      next(error);
    }
  }

  static async approvePurchaseRequest(req: Request, res: Response, next: NextFunction) {
    try {
      const request = await ProcurementService.approvePurchaseRequest(req.tenantId!, req.params.id as string);
      return sendSuccess(res, request);
    } catch (error) {
      next(error);
    }
  }

  static async rejectPurchaseRequest(req: Request, res: Response, next: NextFunction) {
    try {
      const request = await ProcurementService.rejectPurchaseRequest(req.tenantId!, req.params.id as string);
      return sendSuccess(res, request);
    } catch (error) {
      next(error);
    }
  }

  // Purchase Orders
  static async listPurchaseOrders(req: Request, res: Response, next: NextFunction) {
    try {
      const { status, vendorId } = req.query;
      const orders = await ProcurementService.listPurchaseOrders(req.tenantId!, {
        status: status as string,
        vendorId: vendorId as string,
      });
      return sendSuccess(res, orders);
    } catch (error) {
      next(error);
    }
  }

  static async getPurchaseOrderById(req: Request, res: Response, next: NextFunction) {
    try {
      const order = await ProcurementService.getPurchaseOrderById(req.tenantId!, req.params.id as string);
      return sendSuccess(res, order);
    } catch (error) {
      next(error);
    }
  }

  static async createPurchaseOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createPurchaseOrderSchema.parse(req.body);
      const order = await ProcurementService.createPurchaseOrder(req.tenantId!, data);
      return sendCreated(res, order);
    } catch (error) {
      next(error);
    }
  }

  static async updatePurchaseOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updatePurchaseOrderSchema.parse(req.body);
      const order = await ProcurementService.updatePurchaseOrder(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, order);
    } catch (error) {
      next(error);
    }
  }

  static async sendPurchaseOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const order = await ProcurementService.sendPurchaseOrder(req.tenantId!, req.params.id as string);
      return sendSuccess(res, order);
    } catch (error) {
      next(error);
    }
  }

  // Goods Receipts
  static async listGoodsReceipts(req: Request, res: Response, next: NextFunction) {
    try {
      if (req.params.poId) {
        const receipts = await ProcurementService.listGoodsReceiptsByPo(req.tenantId!, req.params.poId as string);
        return sendSuccess(res, receipts);
      }
      const receipts = await ProcurementService.listAllGoodsReceipts(req.tenantId!);
      return sendSuccess(res, receipts);
    } catch (error) {
      next(error);
    }
  }

  static async updateGoodsReceiptStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { id, status, notes, receivedDate, items } = req.body;
      const result = await ProcurementService.updateGoodsReceiptStatus(req.tenantId!, id, status, { notes, receivedDate, items });
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async createGoodsReceipt(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createGoodsReceiptSchema.parse(req.body);
      const receipt = await ProcurementService.createGoodsReceipt(req.tenantId!, data);
      return sendCreated(res, receipt);
    } catch (error) {
      next(error);
    }
  }

  // Vendor Bills
  static async listVendorBills(req: Request, res: Response, next: NextFunction) {
    try {
      const { status, vendorId } = req.query;
      const bills = await ProcurementService.listVendorBills(req.tenantId!, {
        status: status as string,
        vendorId: vendorId as string,
      });
      return sendSuccess(res, bills);
    } catch (error) {
      next(error);
    }
  }

  static async createVendorBill(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createVendorBillSchema.parse(req.body);
      const bill = await ProcurementService.createVendorBill(req.tenantId!, data);
      return sendCreated(res, bill);
    } catch (error) {
      next(error);
    }
  }

  static async approveVendorBill(req: Request, res: Response, next: NextFunction) {
    try {
      const bill = await ProcurementService.approveVendorBill(req.tenantId!, req.params.id as string);
      return sendSuccess(res, bill);
    } catch (error) {
      next(error);
    }
  }

  static async payVendorBill(req: Request, res: Response, next: NextFunction) {
    try {
      const bill = await ProcurementService.payVendorBill(req.tenantId!, req.params.id as string);
      return sendSuccess(res, bill);
    } catch (error) {
      next(error);
    }
  }

  // Material Returns
  static async listMaterialReturns(req: Request, res: Response, next: NextFunction) {
    try {
      const returns = await ProcurementService.listMaterialReturns(req.tenantId!);
      return sendSuccess(res, returns);
    } catch (error) {
      next(error);
    }
  }

  static async createMaterialReturn(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createMaterialReturnSchema.parse(req.body);
      const materialReturn = await ProcurementService.createMaterialReturn(req.tenantId!, data);
      return sendCreated(res, materialReturn);
    } catch (error) {
      next(error);
    }
  }

  static async updateMaterialReturn(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateMaterialReturnSchema.parse(req.body);
      const materialReturn = await ProcurementService.updateMaterialReturn(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, materialReturn);
    } catch (error) {
      next(error);
    }
  }

  // Supplier Quote Comparisons
  static async listSupplierQuotes(req: Request, res: Response, next: NextFunction) {
    try {
      const quotes = await ProcurementService.listSupplierQuotes(req.tenantId!);
      return sendSuccess(res, quotes);
    } catch (error) {
      next(error);
    }
  }

  static async createSupplierQuote(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createSupplierQuoteSchema.parse(req.body);
      const quote = await ProcurementService.createSupplierQuote(req.tenantId!, data);
      return sendCreated(res, quote);
    } catch (error) {
      next(error);
    }
  }

  static async awardSupplierQuote(req: Request, res: Response, next: NextFunction) {
    try {
      const data = awardSupplierQuoteSchema.parse(req.body);
      const quote = await ProcurementService.awardSupplierQuote(req.tenantId!, req.params.id as string, data.vendorName);
      return sendSuccess(res, quote);
    } catch (error) {
      next(error);
    }
  }

  // Warehouse Bins
  static async listWarehouseBins(req: Request, res: Response, next: NextFunction) {
    try {
      const bins = await ProcurementService.listWarehouseBins(req.tenantId!, req.query.warehouseId as string | undefined);
      return sendSuccess(res, bins);
    } catch (error) {
      next(error);
    }
  }

  static async createWarehouseBin(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createWarehouseBinSchema.parse(req.body);
      const bin = await ProcurementService.createWarehouseBin(req.tenantId!, data);
      return sendCreated(res, bin);
    } catch (error) {
      next(error);
    }
  }

  // Warehouse Transfers
  static async listWarehouseTransfers(req: Request, res: Response, next: NextFunction) {
    try {
      const transfers = await ProcurementService.listWarehouseTransfers(req.tenantId!);
      return sendSuccess(res, transfers);
    } catch (error) {
      next(error);
    }
  }

  static async createWarehouseTransfer(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createWarehouseTransferSchema.parse(req.body);
      const transfer = await ProcurementService.createWarehouseTransfer(req.tenantId!, data);
      return sendCreated(res, transfer);
    } catch (error) {
      next(error);
    }
  }

  static async updateWarehouseTransfer(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateWarehouseTransferSchema.parse(req.body);
      const transfer = await ProcurementService.updateWarehouseTransfer(req.tenantId!, req.params.id as string, data.status);
      return sendSuccess(res, transfer);
    } catch (error) {
      next(error);
    }
  }

  // Dashboard
  static async getDashboardStats(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await ProcurementService.getDashboardStats(req.tenantId!);
      return sendSuccess(res, stats);
    } catch (error) {
      next(error);
    }
  }
}
