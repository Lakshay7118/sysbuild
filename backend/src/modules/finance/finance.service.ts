import { prisma } from '../../shared/database/prisma';
import { AppError } from '../../shared/utils/errors';
import { SettingsService } from '../settings/settings.service';

export class FinanceService {
  private static async ensureProject(tenantId: string, projectId?: string | null) {
    if (!projectId) return;
    const project = await prisma.project.findFirst({
      where: { id: projectId, tenantId, deletedAt: null },
      select: { id: true },
    });
    if (!project) throw AppError.notFound('Project');
  }

  private static async ensureCustomer(tenantId: string, customerId?: string | null) {
    if (!customerId) return;
    const customer = await prisma.crmCustomer.findFirst({
      where: { id: customerId, tenantId, deletedAt: null },
      select: { id: true },
    });
    if (!customer) throw AppError.notFound('Customer');
  }

  // Accounts
  static async listAccounts(tenantId: string) {
    return prisma.account.findMany({
      where: { tenantId },
      orderBy: { code: 'asc' },
    });
  }

  static async createAccount(tenantId: string, data: any) {
    return prisma.account.create({
      data: {
        ...data,
        tenantId,
      },
    });
  }

  static async updateAccount(tenantId: string, id: string, data: any) {
    const account = await prisma.account.findFirst({
      where: { id, tenantId },
    });
    if (!account) throw AppError.notFound('Account');

    return prisma.account.update({
      where: { id },
      data,
    });
  }

  // Invoices
  static async generateInvoiceNumber(tenantId: string): Promise<string> {
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0].replace(/-/g, '');
    const prefix = `INV-${dateStr}-`;

    const lastInvoice = await prisma.invoice.findFirst({
      where: {
        tenantId,
        invoiceNumber: { startsWith: prefix },
      },
      orderBy: { invoiceNumber: 'desc' },
    });

    if (!lastInvoice) {
      return `${prefix}001`;
    }

    const lastNumber = parseInt(lastInvoice.invoiceNumber.split('-')[2], 10);
    const newNumber = (lastNumber + 1).toString().padStart(3, '0');
    return `${prefix}${newNumber}`;
  }

  static async listInvoices(tenantId: string, params: any) {
    const page = parseInt(params.page, 10) || 1;
    const limit = parseInt(params.limit, 10) || 10;
    const { status, projectId, customerId, search } = params;
    const skip = (page - 1) * limit;

    const where: any = { tenantId, deletedAt: null };
    if (status) where.status = status;
    if (projectId) where.projectId = projectId;
    if (customerId) where.customerId = customerId;
    if (search) {
      where.invoiceNumber = { contains: search, mode: 'insensitive' };
    }

    const [data, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { project: true, customer: true },
      }),
      prisma.invoice.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  static async getInvoiceById(tenantId: string, id: string) {
    const invoice = await prisma.invoice.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: { payments: true, project: true, customer: true },
    });
    if (!invoice) throw AppError.notFound('Invoice');
    return invoice;
  }

  static async createInvoice(tenantId: string, data: any) {
    await FinanceService.ensureProject(tenantId, data.projectId);
    await FinanceService.ensureCustomer(tenantId, data.customerId);

    const invoiceNumber = await FinanceService.generateInvoiceNumber(tenantId);
    const amount = Number(data.amount || 0);
    const { settings } = await SettingsService.getEffectiveSettings(tenantId);
    const tax = data.tax !== undefined
      ? Number(data.tax || 0)
      : Number(((amount * settings.finance.defaultTaxRate) / 100).toFixed(settings.finance.decimalPrecision));
    const discount = Number(data.discount || 0);
    const totalAmount = amount + tax - discount;

    return prisma.invoice.create({
      data: {
        ...data,
        dueDate: new Date(data.dueDate),
        invoiceNumber,
        amount,
        tax,
        discount,
        totalAmount,
        paidAmount: 0,
        tenantId,
        status: 'PENDING',
      },
    });
  }

  static async updateInvoice(tenantId: string, id: string, data: any) {
    const invoice = await FinanceService.getInvoiceById(tenantId, id);
    await FinanceService.ensureProject(tenantId, data.projectId);
    await FinanceService.ensureCustomer(tenantId, data.customerId);

    let totalAmount = Number(invoice.totalAmount);
    if (data.amount !== undefined || data.tax !== undefined || data.discount !== undefined) {
      const amount = data.amount !== undefined ? Number(data.amount) : Number(invoice.amount);
      const tax = data.tax !== undefined ? Number(data.tax) : Number(invoice.tax || 0);
      const discount = data.discount !== undefined ? Number(data.discount) : Number(invoice.discount || 0);
      totalAmount = amount + tax - discount;
    }

    return prisma.invoice.update({
      where: { id },
      data: {
        ...data,
        dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
        totalAmount,
      },
    });
  }

  static async deleteInvoice(tenantId: string, id: string) {
    await FinanceService.getInvoiceById(tenantId, id);
    return prisma.invoice.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  static async sendInvoice(tenantId: string, id: string) {
    await FinanceService.getInvoiceById(tenantId, id);
    return prisma.invoice.update({
      where: { id },
      data: { status: 'SENT' },
    });
  }

  // Invoice Payments
  static async recordPayment(tenantId: string, invoiceId: string, data: any) {
    const invoice = await FinanceService.getInvoiceById(tenantId, invoiceId);
    const paymentAmount = Number(data.amount);
    const outstandingAmount = Math.max(0, Number(invoice.totalAmount) - Number(invoice.paidAmount || 0));
    if (paymentAmount > outstandingAmount) {
      throw AppError.badRequest('Payment amount exceeds the outstanding invoice balance');
    }

    const newPaidAmount = Number(invoice.paidAmount || 0) + paymentAmount;
    const totalAmount = Number(invoice.totalAmount);

    let newStatus = invoice.status;
    if (newPaidAmount >= totalAmount) {
      newStatus = 'PAID';
    } else if (newPaidAmount > 0) {
      newStatus = 'PARTIALLY_PAID';
    }

    return prisma.$transaction(async (tx) => {
      const payment = await tx.invoicePayment.create({
        data: {
          ...data,
          paymentDate: data.paymentDate ? new Date(data.paymentDate) : new Date(),
          invoiceId,
          tenantId,
        },
      });

      await tx.invoice.update({
        where: { id: invoiceId },
        data: {
          paidAmount: newPaidAmount,
          status: newStatus,
        },
      });

      return payment;
    });
  }

  // Expenses
  static async listExpenses(tenantId: string, params: any) {
    const page = parseInt(params.page, 10) || 1;
    const limit = parseInt(params.limit, 10) || 10;
    const { category, projectId, status } = params;
    const skip = (page - 1) * limit;

    const where: any = { tenantId, deletedAt: null };
    if (category) where.category = category;
    if (projectId) where.projectId = projectId;
    if (status) where.status = status;

    const [data, total] = await Promise.all([
      prisma.expense.findMany({
        where,
        skip,
        take: limit,
        orderBy: { date: 'desc' },
        include: { project: true },
      }),
      prisma.expense.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  static async getExpenseById(tenantId: string, id: string) {
    const expense = await prisma.expense.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: { project: true },
    });
    if (!expense) throw AppError.notFound('Expense');
    return expense;
  }

  static async createExpense(tenantId: string, createdBy: string, data: any) {
    await FinanceService.ensureProject(tenantId, data.projectId);

    return prisma.expense.create({
      data: {
        ...data,
        date: new Date(data.date),
        amount: Number(data.amount),
        createdBy,
        tenantId,
        status: 'PENDING',
      },
    });
  }

  static async updateExpense(tenantId: string, id: string, data: any) {
    await FinanceService.getExpenseById(tenantId, id);
    await FinanceService.ensureProject(tenantId, data.projectId);

    return prisma.expense.update({
      where: { id },
      data: {
        ...data,
        date: data.date ? new Date(data.date) : undefined,
        amount: data.amount ? Number(data.amount) : undefined,
      },
    });
  }

  static async deleteExpense(tenantId: string, id: string) {
    await FinanceService.getExpenseById(tenantId, id);
    return prisma.expense.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  static async approveExpense(tenantId: string, id: string) {
    await FinanceService.getExpenseById(tenantId, id);
    return prisma.expense.update({
      where: { id },
      data: { status: 'APPROVED' },
    });
  }

  // Taxes
  static async listTaxes(tenantId: string) {
    return prisma.tax.findMany({
      where: { tenantId, isActive: true },
      orderBy: { code: 'asc' },
    });
  }

  static async createTax(tenantId: string, data: any) {
    return prisma.tax.create({
      data: {
        ...data,
        rate: Number(data.rate),
        tenantId,
      },
    });
  }

  static async updateTax(tenantId: string, id: string, data: any) {
    const tax = await prisma.tax.findFirst({ where: { id, tenantId } });
    if (!tax) throw AppError.notFound('Tax rate');

    return prisma.tax.update({
      where: { id },
      data: {
        ...data,
        rate: data.rate ? Number(data.rate) : undefined,
      },
    });
  }

  // Dashboard Stats
  static async getDashboardStats(tenantId: string) {
    const [invoices, expenses, overdueCount] = await Promise.all([
      prisma.invoice.findMany({
        where: { tenantId, deletedAt: null },
        select: { totalAmount: true, paidAmount: true, status: true },
      }),
      prisma.expense.findMany({
        where: { tenantId, deletedAt: null, status: 'APPROVED' },
        select: { amount: true },
      }),
      prisma.invoice.count({
        where: {
          tenantId,
          deletedAt: null,
          status: 'PENDING',
          dueDate: { lt: new Date() },
        },
      }),
    ]);

    const totalRevenue = invoices.reduce((sum: number, inv: any) => sum + Number(inv.paidAmount || 0), 0);
    const totalExpenses = expenses.reduce((sum: number, exp: any) => sum + Number(exp.amount || 0), 0);
    const outstandingInvoices = invoices
      .filter((inv: any) => inv.status === 'PENDING' || inv.status === 'PARTIALLY_PAID')
      .reduce((sum: number, inv: any) => sum + (Number(inv.totalAmount) - Number(inv.paidAmount || 0)), 0);

    return {
      totalRevenue,
      totalExpenses,
      netIncome: totalRevenue - totalExpenses,
      outstandingInvoices,
      overdueCount,
    };
  }
}
