import { Request, Response, NextFunction } from 'express';
import { SalesService } from './sales.service';
import { sendSuccess, sendCreated, sendPaginated } from '../../shared/utils/response';

export class SalesController {
  // Quotations
  static async getQuotations(req: Request, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 10;
      const status = req.query.status as string;
      const result = await SalesService.getQuotations(req.tenantId!, page, limit, status);
      return sendPaginated(res, result.data, result.total, page, limit);
    } catch (error) {
      next(error);
    }
  }

  static async getQuotationById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SalesService.getQuotationById(req.tenantId!, req.params.id as string);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async createQuotation(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SalesService.createQuotation(req.tenantId!, req.body);
      return sendCreated(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async updateQuotation(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SalesService.updateQuotation(req.tenantId!, req.params.id as string, req.body);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async deleteQuotation(req: Request, res: Response, next: NextFunction) {
    try {
      await SalesService.deleteQuotation(req.tenantId!, req.params.id as string);
      return sendSuccess(res, { message: 'Quotation deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  static async sendQuotation(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SalesService.sendQuotation(req.tenantId!, req.params.id as string);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async acceptQuotation(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SalesService.acceptQuotation(req.tenantId!, req.params.id as string);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async rejectQuotation(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SalesService.rejectQuotation(req.tenantId!, req.params.id as string);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async approveQuotation(req: Request, res: Response, next: NextFunction) {
    try {
      const { action, adminNote } = req.body;
      const result = await SalesService.approveQuotation(req.tenantId!, req.params.id as string, action, adminNote);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async convertToOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SalesService.convertToOrder(req.tenantId!, req.params.id as string);
      return sendCreated(res, result);
    } catch (error) {
      next(error);
    }
  }

  // Sales Orders
  static async getSalesOrders(req: Request, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 10;
      const result = await SalesService.getSalesOrders(req.tenantId!, page, limit);
      return sendPaginated(res, result.data, result.total, page, limit);
    } catch (error) {
      next(error);
    }
  }

  static async getSalesOrderById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SalesService.getSalesOrderById(req.tenantId!, req.params.id as string);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async createSalesOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SalesService.createSalesOrder(req.tenantId!, req.body);
      return sendCreated(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async updateSalesOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SalesService.updateSalesOrder(req.tenantId!, req.params.id as string, req.body);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  // Contracts
  static async getContracts(req: Request, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 10;
      const result = await SalesService.getContracts(req.tenantId!, page, limit);
      return sendPaginated(res, result.data, result.total, page, limit);
    } catch (error) {
      next(error);
    }
  }

  static async getContractById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SalesService.getContractById(req.tenantId!, req.params.id as string);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async createContract(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SalesService.createContract(req.tenantId!, req.body);
      return sendCreated(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async updateContract(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SalesService.updateContract(req.tenantId!, req.params.id as string, req.body);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }
}
