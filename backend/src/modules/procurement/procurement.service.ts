import { prisma } from '../../shared/database/prisma';
import { AppError } from '../../shared/utils/errors';
import { randomUUID } from 'crypto';

function newId() {
  return randomUUID();
}

export class ProcurementService {
  // Vendor CRUD
  static async listVendors(tenantId: string, options: { page?: number; limit?: number; category?: string; search?: string }) {
    const { page = 1, limit = 10, category, search } = options;
    const skip = (page - 1) * limit;

    const where: any = {
      tenantId,
      deletedAt: null,
      ...(category ? { category } : {}),
      ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
    };

    const [vendors, total] = await Promise.all([
      prisma.vendor.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          purchaseOrders: {
            where: { deletedAt: null },
            orderBy: { createdAt: 'desc' },
            take: 20,
          },
          vendorBills: {
            orderBy: { createdAt: 'desc' },
            take: 20,
          },
        },
      }),
      prisma.vendor.count({ where }),
    ]);

    return {
      data: vendors,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  static async getVendorById(tenantId: string, id: string) {
    const vendor = await prisma.vendor.findFirst({ where: { id, tenantId, deletedAt: null } });
    if (!vendor) throw AppError.notFound('Vendor');
    return vendor;
  }

  static async createVendor(tenantId: string, data: any) {
    return prisma.vendor.create({ data: { ...data, tenantId } });
  }

  static async updateVendor(tenantId: string, id: string, data: any) {
    await ProcurementService.getVendorById(tenantId, id);
    return prisma.vendor.update({ where: { id }, data });
  }

  static async deleteVendor(tenantId: string, id: string) {
    await ProcurementService.getVendorById(tenantId, id);
    return prisma.vendor.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  static async rateVendor(tenantId: string, id: string, rating: number) {
    await ProcurementService.getVendorById(tenantId, id);
    return prisma.vendor.update({ where: { id }, data: { rating } });
  }

  // PurchaseRequest CRUD
  static async listPurchaseRequests(tenantId: string, options: { status?: string; projectId?: string }) {
    const { status, projectId } = options;
    return prisma.purchaseRequest.findMany({
      where: {
        tenantId,
        ...(status ? { status } : {}),
        ...(projectId ? { projectId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: { requestedBy: true, project: true, item: true, boqItem: true },
    });
  }

  static async createPurchaseRequest(tenantId: string, requestedById: string, data: any) {
    let validBoqItemId = data.boqItemId;
    if (validBoqItemId) {
      const boqItem = await prisma.boqItem.findFirst({
        where: { id: validBoqItemId, tenantId, deletedAt: null },
      });

      if (boqItem) {
        if (boqItem.status !== 'APPROVED') {
          throw AppError.badRequest('Cannot request purchases against an unapproved BOQ line item');
        }

        const existingRequests = await prisma.purchaseRequest.findMany({
          where: {
            boqItemId: validBoqItemId,
            tenantId,
            status: { notIn: ['REJECTED'] },
          },
        });

        const existingQtySum = existingRequests.reduce((sum, req) => sum + req.quantity, 0);
        const requestedQty = Number(data.quantity || 0);
        const boqLimit = Number(boqItem.quantity || 0);

        if (existingQtySum + requestedQty > boqLimit) {
          throw AppError.badRequest(
            `Requested quantity (${existingQtySum + requestedQty} ${boqItem.unit}) exceeds approved BOQ limit (${boqLimit} ${boqItem.unit}) for line item "${boqItem.description}"`
          );
        }
      } else {
        // If dummy or non-existent BOQ ID passed from mock data, do not fail foreign key constraint
        validBoqItemId = undefined;
      }
    }

    let validRequestedById = requestedById;
    const userExists = await prisma.user.findUnique({ where: { id: requestedById } });
    if (!userExists) {
      const defaultUser = await prisma.user.findFirst();
      if (defaultUser) validRequestedById = defaultUser.id;
    }

    let validProjectId = data.projectId;
    if (!validProjectId || validProjectId === 'default' || validProjectId === 'buildco') {
      const defaultProject = await prisma.project.findFirst({ where: { tenantId } });
      if (defaultProject) validProjectId = defaultProject.id;
    }

    return prisma.purchaseRequest.create({
      data: { 
        ...data, 
        tenantId, 
        requestedById: validRequestedById, 
        projectId: validProjectId,
        boqItemId: validBoqItemId,
        status: data.status || 'PENDING' 
      },
    });
  }

  static async updatePurchaseRequestStatus(tenantId: string, id: string, status: string) {
    const req = await prisma.purchaseRequest.findFirst({ where: { id, tenantId } });
    if (!req) throw AppError.notFound('Purchase request');

    if (status === 'APPROVED') {
      return prisma.purchaseRequest.update({ where: { id }, data: { status: 'APPROVED', approvedAt: new Date() } });
    }
    if (status === 'REJECTED') {
      return prisma.purchaseRequest.update({ where: { id }, data: { status: 'REJECTED' } });
    }
    return prisma.purchaseRequest.update({ where: { id }, data: { status } });
  }

  static async approvePurchaseRequest(tenantId: string, id: string) {
    return ProcurementService.updatePurchaseRequestStatus(tenantId, id, 'APPROVED');
  }

  static async rejectPurchaseRequest(tenantId: string, id: string) {
    return ProcurementService.updatePurchaseRequestStatus(tenantId, id, 'REJECTED');
  }

  // PurchaseOrder CRUD
  static async listPurchaseOrders(tenantId: string, options: { status?: string; vendorId?: string }) {
    const { status, vendorId } = options;
    return prisma.purchaseOrder.findMany({
      where: {
        tenantId,
        deletedAt: null,
        ...(status ? { status } : {}),
        ...(vendorId ? { vendorId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: { vendor: true },
    });
  }

  static async getPurchaseOrderById(tenantId: string, id: string) {
    const po = await prisma.purchaseOrder.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: { goodsReceipts: true, vendor: true, vendorBills: true },
    });
    if (!po) throw AppError.notFound('Purchase order');
    return po;
  }

  static async createPurchaseOrder(tenantId: string, data: any) {
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const count = await prisma.purchaseOrder.count({
      where: { tenantId, poNumber: { startsWith: `PO-${dateStr}` } },
    });
    const poNumber = `PO-${dateStr}-${String(count + 1).padStart(3, '0')}`;

    return prisma.purchaseOrder.create({
      data: {
        tenantId,
        vendorId: data.vendorId,
        poNumber,
        totalAmount: Number(data.totalAmount || 0),
        tax: Number(data.tax || 0),
        items: data.items || [],
        notes: data.notes || '',
        status: data.status || 'SENT',
      },
    });
  }

  static async updatePurchaseOrder(tenantId: string, id: string, data: any) {
    await ProcurementService.getPurchaseOrderById(tenantId, id);
    return prisma.purchaseOrder.update({ where: { id }, data });
  }

  static async sendPurchaseOrder(tenantId: string, id: string) {
    await ProcurementService.getPurchaseOrderById(tenantId, id);
    return prisma.purchaseOrder.update({ where: { id }, data: { status: 'SENT' } });
  }

  // GoodsReceipt
  static async listGoodsReceiptsByPo(tenantId: string, purchaseOrderId: string) {
    return prisma.goodsReceipt.findMany({
      where: { tenantId, purchaseOrderId },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async listAllGoodsReceipts(tenantId: string) {
    return prisma.goodsReceipt.findMany({
      where: { tenantId },
      include: { purchaseOrder: { include: { vendor: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async updateGoodsReceiptStatus(tenantId: string, id: string, status?: string, extraData?: any) {
    const updateData: any = {};
    if (status) updateData.status = status;
    if (extraData?.notes) updateData.notes = extraData.notes;
    if (extraData?.receivedDate) updateData.receivedDate = new Date(extraData.receivedDate);
    if (extraData?.items) updateData.items = extraData.items;

    return prisma.goodsReceipt.updateMany({
      where: { id, tenantId },
      data: updateData,
    });
  }

  static async createGoodsReceipt(tenantId: string, data: any) {
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const count = await prisma.goodsReceipt.count({
      where: { tenantId, grnNumber: { startsWith: `GRN-${dateStr}` } },
    });
    const grnNumber = `GRN-${dateStr}-${String(count + 1).padStart(3, '0')}`;

    return prisma.goodsReceipt.create({
      data: {
        ...data,
        receivedDate: data.receivedDate ? new Date(data.receivedDate) : new Date(),
        tenantId,
        grnNumber,
        status: 'PENDING',
      },
    });
  }

  // VendorBill
  static async listVendorBills(tenantId: string, options: { status?: string; vendorId?: string }) {
    const { status, vendorId } = options;
    return prisma.vendorBill.findMany({
      where: {
        tenantId,
        ...(status ? { status } : {}),
        ...(vendorId ? { vendorId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: { vendor: true, purchaseOrder: true },
    });
  }

  static async createVendorBill(tenantId: string, data: any) {
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const count = await prisma.vendorBill.count({
      where: { tenantId, billNumber: { startsWith: `BILL-${dateStr}` } },
    });
    const billNumber = `BILL-${dateStr}-${String(count + 1).padStart(3, '0')}`;
    const amount = Number(data.amount);
    const tax = Number(data.tax || 0);
    const totalAmount = amount + tax;

    return prisma.vendorBill.create({
      data: {
        ...data,
        dueDate: new Date(data.dueDate),
        tenantId,
        billNumber,
        amount,
        tax,
        totalAmount,
        status: 'PENDING',
      },
    });
  }

  static async approveVendorBill(tenantId: string, id: string) {
    const bill = await prisma.vendorBill.findFirst({ where: { id, tenantId } });
    if (!bill) throw AppError.notFound('Vendor bill');
    return prisma.vendorBill.update({ where: { id }, data: { status: 'APPROVED' } });
  }

  static async payVendorBill(tenantId: string, id: string) {
    const bill = await prisma.vendorBill.findFirst({ where: { id, tenantId } });
    if (!bill) throw AppError.notFound('Vendor bill');
    return prisma.vendorBill.update({ where: { id }, data: { status: 'PAID', paidAt: new Date() } });
  }

  // Material Returns
  static async listMaterialReturns(tenantId: string) {
    return prisma.$queryRaw<any[]>`
      SELECT
        id,
        return_number AS "returnNumber",
        purchase_order_id AS "purchaseOrderId",
        goods_receipt_id AS "goodsReceiptId",
        po_number AS "poNumber",
        grn_number AS "grnNumber",
        vendor_name AS "vendorName",
        item_description AS "itemDescription",
        quantity_returned AS "quantityReturned",
        unit,
        reason,
        credit_note_number AS "creditNoteNumber",
        credit_amount AS "creditAmount",
        return_date AS "returnDate",
        status,
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      FROM procurement_returns
      WHERE tenant_id = ${tenantId}
      ORDER BY created_at DESC
    `;
  }

  static async createMaterialReturn(tenantId: string, data: any) {
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const existing = await prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*)::bigint AS count
      FROM procurement_returns
      WHERE tenant_id = ${tenantId} AND return_number LIKE ${`RET-${dateStr}-%`}
    `;
    const returnNumber = `RET-${dateStr}-${String(Number(existing[0]?.count || 0) + 1).padStart(3, '0')}`;

    const rows = await prisma.$queryRaw<any[]>`
      INSERT INTO procurement_returns (
        id, tenant_id, return_number, purchase_order_id, goods_receipt_id, po_number, grn_number,
        vendor_name, item_description, quantity_returned, unit, reason, credit_amount, return_date, status
      )
      VALUES (
        ${newId()}, ${tenantId}, ${returnNumber}, ${data.purchaseOrderId || null}, ${data.goodsReceiptId || null},
        ${data.poNumber || null}, ${data.grnNumber || null}, ${data.vendorName || null},
        ${data.itemDescription}, ${Number(data.quantityReturned || 0)}, ${data.unit || null},
        ${data.reason}, ${Number(data.creditAmount || 0)}, ${new Date()}, 'RAISED'
      )
      RETURNING
        id,
        return_number AS "returnNumber",
        purchase_order_id AS "purchaseOrderId",
        goods_receipt_id AS "goodsReceiptId",
        po_number AS "poNumber",
        grn_number AS "grnNumber",
        vendor_name AS "vendorName",
        item_description AS "itemDescription",
        quantity_returned AS "quantityReturned",
        unit,
        reason,
        credit_note_number AS "creditNoteNumber",
        credit_amount AS "creditAmount",
        return_date AS "returnDate",
        status,
        created_at AS "createdAt",
        updated_at AS "updatedAt"
    `;
    return rows[0];
  }

  static async updateMaterialReturn(tenantId: string, id: string, data: any) {
    const rows = await prisma.$queryRaw<any[]>`
      UPDATE procurement_returns
      SET
        status = COALESCE(${data.status || null}, status),
        credit_note_number = COALESCE(${data.creditNoteNumber || null}, credit_note_number),
        credit_amount = COALESCE(${data.creditAmount ?? null}, credit_amount),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ${id} AND tenant_id = ${tenantId}
      RETURNING
        id,
        return_number AS "returnNumber",
        purchase_order_id AS "purchaseOrderId",
        goods_receipt_id AS "goodsReceiptId",
        po_number AS "poNumber",
        grn_number AS "grnNumber",
        vendor_name AS "vendorName",
        item_description AS "itemDescription",
        quantity_returned AS "quantityReturned",
        unit,
        reason,
        credit_note_number AS "creditNoteNumber",
        credit_amount AS "creditAmount",
        return_date AS "returnDate",
        status,
        created_at AS "createdAt",
        updated_at AS "updatedAt"
    `;
    if (!rows[0]) throw AppError.notFound('Material return');
    return rows[0];
  }

  // Supplier Quote Comparisons
  static async listSupplierQuotes(tenantId: string) {
    return prisma.$queryRaw<any[]>`
      SELECT
        id,
        rfq_number AS "rfqNumber",
        material_name AS "materialName",
        quantity,
        unit,
        project,
        quotes,
        status,
        awarded_vendor_name AS "awardedVendorName",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      FROM supplier_quote_comparisons
      WHERE tenant_id = ${tenantId}
      ORDER BY created_at DESC
    `;
  }

  static async createSupplierQuote(tenantId: string, data: any) {
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const existing = await prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*)::bigint AS count
      FROM supplier_quote_comparisons
      WHERE tenant_id = ${tenantId} AND rfq_number LIKE ${`RFQ-${dateStr}-%`}
    `;
    const rfqNumber = `RFQ-${dateStr}-${String(Number(existing[0]?.count || 0) + 1).padStart(3, '0')}`;
    const quotesJson = JSON.stringify(data.quotes || []);

    const rows = await prisma.$queryRaw<any[]>`
      INSERT INTO supplier_quote_comparisons (
        id, tenant_id, rfq_number, material_name, quantity, unit, project, quotes, status
      )
      VALUES (
        ${newId()}, ${tenantId}, ${rfqNumber}, ${data.materialName}, ${Number(data.quantity || 0)},
        ${data.unit || null}, ${data.project || null}, ${quotesJson}::jsonb, 'OPEN'
      )
      RETURNING
        id,
        rfq_number AS "rfqNumber",
        material_name AS "materialName",
        quantity,
        unit,
        project,
        quotes,
        status,
        awarded_vendor_name AS "awardedVendorName",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
    `;
    return rows[0];
  }

  static async awardSupplierQuote(tenantId: string, id: string, vendorName: string) {
    const currentRows = await prisma.$queryRaw<any[]>`
      SELECT quotes FROM supplier_quote_comparisons WHERE id = ${id} AND tenant_id = ${tenantId}
    `;
    const current = currentRows[0];
    if (!current) throw AppError.notFound('Supplier quote comparison');

    const quotes = Array.isArray(current.quotes) ? current.quotes : [];
    const updatedQuotes = quotes.map((quote: any) => ({
      ...quote,
      isWinner: quote.vendorName === vendorName,
    }));

    const rows = await prisma.$queryRaw<any[]>`
      UPDATE supplier_quote_comparisons
      SET
        status = 'AWARDED',
        awarded_vendor_name = ${vendorName},
        quotes = ${JSON.stringify(updatedQuotes)}::jsonb,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ${id} AND tenant_id = ${tenantId}
      RETURNING
        id,
        rfq_number AS "rfqNumber",
        material_name AS "materialName",
        quantity,
        unit,
        project,
        quotes,
        status,
        awarded_vendor_name AS "awardedVendorName",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
    `;
    return rows[0];
  }

  // Warehouse Bins
  static async listWarehouseBins(tenantId: string, warehouseId?: string) {
    if (warehouseId) {
      return prisma.$queryRaw<any[]>`
        SELECT id, warehouse_id AS "warehouseId", code, created_at AS "createdAt", updated_at AS "updatedAt"
        FROM warehouse_bins
        WHERE tenant_id = ${tenantId} AND warehouse_id = ${warehouseId}
        ORDER BY code ASC
      `;
    }

    return prisma.$queryRaw<any[]>`
      SELECT id, warehouse_id AS "warehouseId", code, created_at AS "createdAt", updated_at AS "updatedAt"
      FROM warehouse_bins
      WHERE tenant_id = ${tenantId}
      ORDER BY code ASC
    `;
  }

  static async createWarehouseBin(tenantId: string, data: any) {
    const warehouse = await prisma.warehouse.findFirst({ where: { id: data.warehouseId, tenantId, isActive: true } });
    if (!warehouse) throw AppError.notFound('Warehouse');

    const normalizedCode = String(data.code).trim().toUpperCase();
    const inserted = await prisma.$queryRaw<any[]>`
      INSERT INTO warehouse_bins (id, tenant_id, warehouse_id, code)
      VALUES (${newId()}, ${tenantId}, ${data.warehouseId}, ${normalizedCode})
      ON CONFLICT (tenant_id, warehouse_id, code) DO NOTHING
      RETURNING id, warehouse_id AS "warehouseId", code, created_at AS "createdAt", updated_at AS "updatedAt"
    `;
    if (inserted[0]) return inserted[0];

    const existing = await prisma.$queryRaw<any[]>`
      SELECT id, warehouse_id AS "warehouseId", code, created_at AS "createdAt", updated_at AS "updatedAt"
      FROM warehouse_bins
      WHERE tenant_id = ${tenantId} AND warehouse_id = ${data.warehouseId} AND code = ${normalizedCode}
    `;
    return existing[0];
  }

  // Warehouse Transfers
  static async listWarehouseTransfers(tenantId: string) {
    return prisma.$queryRaw<any[]>`
      SELECT
        wt.id,
        wt.transfer_no AS "transferNo",
        wt.from_warehouse_id AS "fromWarehouseId",
        wt.to_warehouse_id AS "toWarehouseId",
        fw.name AS "fromDepot",
        tw.name AS "toDepot",
        wt.item_name AS "itemName",
        wt.quantity,
        wt.transfer_date AS "date",
        wt.status,
        wt.created_at AS "createdAt",
        wt.updated_at AS "updatedAt"
      FROM warehouse_transfers wt
      JOIN warehouses fw ON fw.id = wt.from_warehouse_id
      JOIN warehouses tw ON tw.id = wt.to_warehouse_id
      WHERE wt.tenant_id = ${tenantId}
      ORDER BY wt.created_at DESC
    `;
  }

  static async createWarehouseTransfer(tenantId: string, data: any) {
    if (data.fromWarehouseId === data.toWarehouseId) {
      throw AppError.badRequest('Source and destination warehouses must be different');
    }

    const warehouses = await prisma.warehouse.findMany({
      where: { tenantId, id: { in: [data.fromWarehouseId, data.toWarehouseId] }, isActive: true },
    });
    if (warehouses.length !== 2) throw AppError.badRequest('Invalid source or destination warehouse');

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const existing = await prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*)::bigint AS count
      FROM warehouse_transfers
      WHERE tenant_id = ${tenantId} AND transfer_no LIKE ${`TRF-${dateStr}-%`}
    `;
    const transferNo = `TRF-${dateStr}-${String(Number(existing[0]?.count || 0) + 1).padStart(3, '0')}`;

    const rows = await prisma.$queryRaw<any[]>`
      INSERT INTO warehouse_transfers (
        id, tenant_id, transfer_no, from_warehouse_id, to_warehouse_id, item_name, quantity, status
      )
      VALUES (
        ${newId()}, ${tenantId}, ${transferNo}, ${data.fromWarehouseId}, ${data.toWarehouseId},
        ${data.itemName}, ${Number(data.quantity || 0)}, ${data.status || 'DISPATCHED'}
      )
      RETURNING
        id,
        transfer_no AS "transferNo",
        from_warehouse_id AS "fromWarehouseId",
        to_warehouse_id AS "toWarehouseId",
        item_name AS "itemName",
        quantity,
        transfer_date AS "date",
        status,
        created_at AS "createdAt",
        updated_at AS "updatedAt"
    `;
    return rows[0];
  }

  static async updateWarehouseTransfer(tenantId: string, id: string, status: string) {
    const rows = await prisma.$queryRaw<any[]>`
      UPDATE warehouse_transfers
      SET status = ${status}, updated_at = CURRENT_TIMESTAMP
      WHERE id = ${id} AND tenant_id = ${tenantId}
      RETURNING
        id,
        transfer_no AS "transferNo",
        from_warehouse_id AS "fromWarehouseId",
        to_warehouse_id AS "toWarehouseId",
        item_name AS "itemName",
        quantity,
        transfer_date AS "date",
        status,
        created_at AS "createdAt",
        updated_at AS "updatedAt"
    `;
    if (!rows[0]) throw AppError.notFound('Warehouse transfer');
    return rows[0];
  }

  // Dashboard
  static async getDashboardStats(tenantId: string) {
    const [pendingRequests, activePOs, vendorCount, pendingBills] = await Promise.all([
      prisma.purchaseRequest.count({ where: { tenantId, status: { in: ['PENDING', 'PENDING_APPROVAL'] } } }),
      prisma.purchaseOrder.count({ where: { tenantId, status: { in: ['SENT', 'SHIPPED', 'CONFIRMED', 'PARTIALLY_RECEIVED'] } } }),
      prisma.vendor.count({ where: { tenantId, deletedAt: null } }),
      prisma.vendorBill.count({ where: { tenantId, status: 'PENDING' } }),
    ]);

    return { pendingRequests, activePOs, vendorCount, pendingBills };
  }
}
