import { prisma } from '../../shared/database/prisma';
import { AppError } from '../../shared/utils/errors';

// Helper for generating sequential numbers
async function generateNumber(tenantId: string, prefix: string, model: 'quotation' | 'salesOrder' | 'contract'): Promise<string> {
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, ''); // YYYYMMDD

  const startOfDay = new Date(today.setHours(0, 0, 0, 0));
  const endOfDay = new Date(today.setHours(23, 59, 59, 999));

  let count = 0;
  if (model === 'quotation') {
    count = await prisma.quotation.count({
      where: {
        tenantId,
        createdAt: { gte: startOfDay, lte: endOfDay },
      },
    });
  } else if (model === 'salesOrder') {
    count = await prisma.salesOrder.count({
      where: {
        tenantId,
        createdAt: { gte: startOfDay, lte: endOfDay },
      },
    });
  } else if (model === 'contract') {
    count = await prisma.contract.count({
      where: {
        tenantId,
        createdAt: { gte: startOfDay, lte: endOfDay },
      },
    });
  }

  const sequence = (count + 1).toString().padStart(3, '0');
  return `${prefix}-${dateStr}-${sequence}`;
}

export class SalesService {
  // --- Quotations ---
  static async getQuotations(tenantId: string, page: number = 1, limit: number = 10, status?: string) {
    const where: any = { tenantId, deletedAt: null };
    if (status) where.status = status;

    const [data, total] = await Promise.all([
      prisma.quotation.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.quotation.count({ where }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  static async getQuotationById(tenantId: string, id: string) {
    const quotation = await prisma.quotation.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!quotation) throw AppError.notFound('Quotation');
    return quotation;
  }

  static async createQuotation(tenantId: string, data: any) {
    const quoteNumber = data.quoteNumber || `QT-2026-${Math.floor(100 + Math.random() * 900)}`;
    const amount = Number(data.amount || data.totalAmount || 0);
    const tax = Number(data.tax || 0);
    const discount = Number(data.discount || 0);
    const totalAmount = Number(data.totalAmount) || (amount + tax - discount);

    let validCustomerId: string | undefined = undefined;
    if (data.customerId) {
      const cust = await prisma.crmCustomer.findUnique({ where: { id: data.customerId } });
      if (cust) validCustomerId = cust.id;
    }

    return prisma.quotation.create({
      data: {
        tenantId,
        quoteNumber,
        title: data.title || data.clientName || 'Quotation',
        amount,
        tax,
        discount,
        totalAmount,
        status: data.status || 'PENDING',
        notes: data.notes || undefined,
        validUntil: data.validUntil ? new Date(data.validUntil) : undefined,
        customerId: validCustomerId,
        opportunityId: data.opportunityId || undefined,
        leadId: data.leadId || undefined,
        items: data.items || [],
      },
    });
  }

  static async updateQuotation(tenantId: string, id: string, data: any) {
    const quotation = await SalesService.getQuotationById(tenantId, id);

    let totalAmount = Number(quotation.totalAmount);
    if (data.amount !== undefined || data.tax !== undefined || data.discount !== undefined || data.totalAmount !== undefined) {
      const amount = data.amount !== undefined ? Number(data.amount) : Number(quotation.amount);
      const tax = data.tax !== undefined ? Number(data.tax) : Number(quotation.tax || 0);
      const discount = data.discount !== undefined ? Number(data.discount) : Number(quotation.discount || 0);
      totalAmount = data.totalAmount !== undefined ? Number(data.totalAmount) : amount + tax - discount;
    }

    const {
      clientName,
      version,
      totalAmount: _totalAmount,
      validUntil,
      customerId,
      leadId,
      opportunityId,
      ...rest
    } = data;

    const updateData: any = {
      ...rest,
      totalAmount,
    };

    if (clientName !== undefined && updateData.title === undefined) {
      updateData.title = clientName;
    }

    if (validUntil !== undefined) {
      updateData.validUntil = validUntil ? new Date(validUntil) : null;
    }

    if (customerId !== undefined) updateData.customerId = customerId || null;
    if (leadId !== undefined) updateData.leadId = leadId || null;
    if (opportunityId !== undefined) updateData.opportunityId = opportunityId || null;

    return prisma.quotation.update({
      where: { id },
      data: updateData,
    });
  }

  static async deleteQuotation(tenantId: string, id: string) {
    await SalesService.getQuotationById(tenantId, id);
    return prisma.quotation.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  static async sendQuotation(tenantId: string, id: string) {
    await SalesService.getQuotationById(tenantId, id);
    return prisma.quotation.update({
      where: { id },
      data: { status: 'SENT' },
    });
  }

  static async acceptQuotation(tenantId: string, id: string) {
    await SalesService.getQuotationById(tenantId, id);
    return prisma.quotation.update({
      where: { id },
      data: { status: 'ACCEPTED' },
    });
  }

  static async rejectQuotation(tenantId: string, id: string) {
    await SalesService.getQuotationById(tenantId, id);
    return prisma.quotation.update({
      where: { id },
      data: { status: 'REJECTED' },
    });
  }

  static async approveQuotation(tenantId: string, id: string, action: string, adminNote?: string) {
    const status = action === 'DECLINE' || action === 'REJECT' ? 'DECLINED' : 'APPROVED';
    return prisma.quotation.update({
      where: { id },
      data: {
        status,
        notes: adminNote || undefined,
      },
    });
  }

  static async convertToOrder(tenantId: string, id: string) {
    const quotation = await SalesService.getQuotationById(tenantId, id);
    if (!quotation.customerId) {
      throw AppError.badRequest('Quotation must have a customer associated to convert to sales order');
    }

    const orderNumber = await generateNumber(tenantId, 'SO', 'salesOrder');

    return prisma.$transaction(async (tx) => {
      await tx.quotation.update({
        where: { id },
        data: { status: 'ACCEPTED' },
      });

      return tx.salesOrder.create({
        data: {
          tenantId,
          quotationId: quotation.id,
          customerId: quotation.customerId!,
          orderNumber,
          totalAmount: quotation.totalAmount,
          tax: quotation.tax,
          items: quotation.items || [],
          status: 'PENDING',
        },
      });
    });
  }

  // --- Sales Orders ---
  static async getSalesOrders(tenantId: string, page: number = 1, limit: number = 10) {
    const where: any = { tenantId, deletedAt: null };

    const [data, total] = await Promise.all([
      prisma.salesOrder.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { customer: true },
      }),
      prisma.salesOrder.count({ where }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  static async getSalesOrderById(tenantId: string, id: string) {
    const order = await prisma.salesOrder.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: { customer: true, quotation: true },
    });
    if (!order) throw AppError.notFound('Sales order');
    return order;
  }

  static async createSalesOrder(tenantId: string, data: any) {
    const orderNumber = await generateNumber(tenantId, 'SO', 'salesOrder');
    return prisma.salesOrder.create({
      data: {
        ...data,
        orderNumber,
        tenantId,
        status: 'PENDING',
      },
    });
  }

  static async updateSalesOrder(tenantId: string, id: string, data: any) {
    await SalesService.getSalesOrderById(tenantId, id);
    return prisma.salesOrder.update({
      where: { id },
      data,
    });
  }

  // --- Contracts ---
  static async getContracts(tenantId: string, page: number = 1, limit: number = 10) {
    const where: any = { tenantId, deletedAt: null };

    const [data, total] = await Promise.all([
      prisma.contract.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { customer: true, project: true },
      }),
      prisma.contract.count({ where }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  static async getContractById(tenantId: string, id: string) {
    const contract = await prisma.contract.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: { customer: true, project: true },
    });
    if (!contract) throw AppError.notFound('Contract');
    return contract;
  }

  static async createContract(tenantId: string, data: any) {
    const contractNumber = await generateNumber(tenantId, 'CT', 'contract');
    return prisma.contract.create({
      data: {
        ...data,
        contractNumber,
        tenantId,
        status: 'DRAFT',
      },
    });
  }

  static async updateContract(tenantId: string, id: string, data: any) {
    await SalesService.getContractById(tenantId, id);
    return prisma.contract.update({
      where: { id },
      data,
    });
  }
}
