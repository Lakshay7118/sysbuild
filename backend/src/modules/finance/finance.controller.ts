import { Request, Response, NextFunction } from 'express';
import { FinanceService } from './finance.service';
import { sendSuccess, sendCreated, sendPaginated } from '../../shared/utils/response';
import {
  createAccountSchema,
  createInvoiceSchema,
  updateInvoiceSchema,
  createPaymentSchema,
  createExpenseSchema,
  updateExpenseSchema,
  createTaxSchema,
} from './finance.schema';

export class FinanceController {
  // Accounts
  static async listAccounts(req: Request, res: Response, next: NextFunction) {
    try {
      const accounts = await FinanceService.listAccounts(req.tenantId!);
      return sendSuccess(res, accounts);
    } catch (error) {
      next(error);
    }
  }

  static async createAccount(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createAccountSchema.parse(req.body);
      const account = await FinanceService.createAccount(req.tenantId!, data);
      return sendCreated(res, account);
    } catch (error) {
      next(error);
    }
  }

  static async updateAccount(req: Request, res: Response, next: NextFunction) {
    try {
      const account = await FinanceService.updateAccount(req.tenantId!, req.params.id as string, req.body);
      return sendSuccess(res, account);
    } catch (error) {
      next(error);
    }
  }

  // Invoices
  static async listInvoices(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await FinanceService.listInvoices(req.tenantId!, req.query);
      return sendPaginated(res, result.data, result.total, result.page, result.limit);
    } catch (error) {
      next(error);
    }
  }

  static async getInvoiceById(req: Request, res: Response, next: NextFunction) {
    try {
      const invoice = await FinanceService.getInvoiceById(req.tenantId!, req.params.id as string);
      return sendSuccess(res, invoice);
    } catch (error) {
      next(error);
    }
  }

  static async createInvoice(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createInvoiceSchema.parse(req.body);
      const invoice = await FinanceService.createInvoice(req.tenantId!, data);
      return sendCreated(res, invoice);
    } catch (error) {
      next(error);
    }
  }

  static async updateInvoice(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateInvoiceSchema.parse(req.body);
      const invoice = await FinanceService.updateInvoice(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, invoice);
    } catch (error) {
      next(error);
    }
  }

  static async deleteInvoice(req: Request, res: Response, next: NextFunction) {
    try {
      await FinanceService.deleteInvoice(req.tenantId!, req.params.id as string);
      return sendSuccess(res, { message: 'Invoice deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  static async sendInvoice(req: Request, res: Response, next: NextFunction) {
    try {
      const invoice = await FinanceService.sendInvoice(req.tenantId!, req.params.id as string);
      return sendSuccess(res, invoice);
    } catch (error) {
      next(error);
    }
  }

  static async recordPayment(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createPaymentSchema.parse(req.body);
      const payment = await FinanceService.recordPayment(req.tenantId!, req.params.id as string, data);
      return sendCreated(res, payment);
    } catch (error) {
      next(error);
    }
  }

  // Expenses
  static async listExpenses(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await FinanceService.listExpenses(req.tenantId!, req.query);
      return sendPaginated(res, result.data, result.total, result.page, result.limit);
    } catch (error) {
      next(error);
    }
  }

  static async getExpenseById(req: Request, res: Response, next: NextFunction) {
    try {
      const expense = await FinanceService.getExpenseById(req.tenantId!, req.params.id as string);
      return sendSuccess(res, expense);
    } catch (error) {
      next(error);
    }
  }

  static async createExpense(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createExpenseSchema.parse(req.body);
      const expense = await FinanceService.createExpense(req.tenantId!, req.user!.userId, data);
      return sendCreated(res, expense);
    } catch (error) {
      next(error);
    }
  }

  static async updateExpense(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateExpenseSchema.parse(req.body);
      const expense = await FinanceService.updateExpense(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, expense);
    } catch (error) {
      next(error);
    }
  }

  static async deleteExpense(req: Request, res: Response, next: NextFunction) {
    try {
      await FinanceService.deleteExpense(req.tenantId!, req.params.id as string);
      return sendSuccess(res, { message: 'Expense deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  static async approveExpense(req: Request, res: Response, next: NextFunction) {
    try {
      const expense = await FinanceService.approveExpense(req.tenantId!, req.params.id as string);
      return sendSuccess(res, expense);
    } catch (error) {
      next(error);
    }
  }

  // Taxes
  static async listTaxes(req: Request, res: Response, next: NextFunction) {
    try {
      const taxes = await FinanceService.listTaxes(req.tenantId!);
      return sendSuccess(res, taxes);
    } catch (error) {
      next(error);
    }
  }

  static async createTax(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createTaxSchema.parse(req.body);
      const tax = await FinanceService.createTax(req.tenantId!, data);
      return sendCreated(res, tax);
    } catch (error) {
      next(error);
    }
  }

  static async updateTax(req: Request, res: Response, next: NextFunction) {
    try {
      const tax = await FinanceService.updateTax(req.tenantId!, req.params.id as string, req.body);
      return sendSuccess(res, tax);
    } catch (error) {
      next(error);
    }
  }

  // Dashboard Stats
  static async getDashboardStats(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await FinanceService.getDashboardStats(req.tenantId!);
      return sendSuccess(res, stats);
    } catch (error) {
      next(error);
    }
  }
}
