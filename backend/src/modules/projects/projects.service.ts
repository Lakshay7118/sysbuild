import { prisma } from '../../shared/database/prisma';
import { AppError } from '../../shared/utils/errors';
import { env } from '../../shared/config/env';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'crypto';

export class ProjectsService {
  private static projectSubmoduleTablesReady?: Promise<void>;

  private static isAuthBypassEnabled() {
    return env.DISABLE_AUTH && env.NODE_ENV !== 'production';
  }

  private static calculateMilestoneProgress(milestones: Array<{ status?: string }>) {
    if (milestones.length === 0) return 0;

    const completed = milestones.filter((milestone) => String(milestone.status || '').toUpperCase() === 'COMPLETED').length;
    return Math.round((completed / milestones.length) * 100);
  }

  private static toMilestoneProgressItem(milestone: any) {
    const status = String(milestone.status || 'PENDING').toUpperCase();
    const actual = status === 'COMPLETED' ? 100 : 0;

    return {
      id: milestone.id,
      projectId: milestone.projectId,
      title: milestone.title,
      description: milestone.description,
      dueDate: milestone.dueDate,
      status,
      completedAt: milestone.completedAt,
      name: milestone.title || 'Project Milestone',
      planned: 100,
      actual,
      color:
        status === 'COMPLETED'
          ? 'bg-emerald-500'
          : status === 'IN_PROGRESS'
            ? 'bg-blue-500'
            : status === 'DELAYED'
              ? 'bg-red-500'
              : 'bg-slate-300',
    };
  }

  private static ensureProjectSubmoduleTables() {
    if (!this.projectSubmoduleTablesReady) {
      this.projectSubmoduleTablesReady = (async () => {
        await prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS project_estimations (
            id TEXT PRIMARY KEY,
            tenant_id TEXT NOT NULL,
            project_id TEXT NOT NULL,
            material_cost DECIMAL(15, 2) NOT NULL DEFAULT 0,
            labour_cost DECIMAL(15, 2) NOT NULL DEFAULT 0,
            equipment_cost DECIMAL(15, 2) NOT NULL DEFAULT 0,
            transport_cost DECIMAL(15, 2) NOT NULL DEFAULT 0,
            overhead_cost DECIMAL(15, 2) NOT NULL DEFAULT 0,
            profit_margin DECIMAL(5, 2) NOT NULL DEFAULT 0,
            subtotal DECIMAL(15, 2) NOT NULL DEFAULT 0,
            grand_total DECIMAL(15, 2) NOT NULL DEFAULT 0,
            status TEXT NOT NULL DEFAULT 'DRAFT',
            approved_at TIMESTAMP(3),
            created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT project_estimations_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
            CONSTRAINT project_estimations_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
          )
        `);
        await prisma.$executeRawUnsafe('CREATE UNIQUE INDEX IF NOT EXISTS project_estimations_tenant_project_key ON project_estimations(tenant_id, project_id)');
        await prisma.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS project_estimations_tenant_id_idx ON project_estimations(tenant_id)');
        await prisma.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS project_estimations_project_id_idx ON project_estimations(project_id)');

        await prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS project_tenders (
            id TEXT PRIMARY KEY,
            tenant_id TEXT NOT NULL,
            project_id TEXT NOT NULL,
            reference TEXT NOT NULL,
            title TEXT NOT NULL,
            boq_category TEXT,
            closing_date TIMESTAMP(3),
            estimated_budget DECIMAL(15, 2) NOT NULL DEFAULT 0,
            status TEXT NOT NULL DEFAULT 'OPEN',
            bids JSONB NOT NULL DEFAULT '[]'::jsonb,
            created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            deleted_at TIMESTAMP(3),
            CONSTRAINT project_tenders_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
            CONSTRAINT project_tenders_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
          )
        `);
        await prisma.$executeRawUnsafe('CREATE UNIQUE INDEX IF NOT EXISTS project_tenders_tenant_reference_key ON project_tenders(tenant_id, reference)');
        await prisma.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS project_tenders_tenant_id_idx ON project_tenders(tenant_id)');
        await prisma.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS project_tenders_project_id_idx ON project_tenders(project_id)');
        await prisma.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS project_tenders_status_idx ON project_tenders(status)');
      })();
    }

    return this.projectSubmoduleTablesReady;
  }

  static async list(
    tenantId: string,
    params: { page?: number | string; limit?: number | string; status?: string; priority?: string; managerId?: string; search?: string }
  ) {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(params.limit) || 10));
    const skip = (page - 1) * limit;

    const where: Prisma.ProjectWhereInput = {
      tenantId,
      deletedAt: null,
    };

    if (params.status) where.status = params.status;
    if (params.priority) where.priority = params.priority;
    if (params.managerId) where.managerId = params.managerId;
    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: 'insensitive' } },
        { code: { contains: params.search, mode: 'insensitive' } },
        { clientName: { contains: params.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      prisma.project.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: true,
          milestones: { orderBy: { dueDate: 'asc' } },
          _count: {
            select: { milestones: true, tasks: true, members: true, boqItems: true },
          },
        },
      }),
      prisma.project.count({ where }),
    ]);

    const projects = data.map((project) => {
      const milestoneProgress = this.calculateMilestoneProgress(project.milestones);

      return {
        ...project,
        progress: project.milestones.length > 0 ? milestoneProgress : project.progress,
        milestones: project.milestones.map((milestone) => this.toMilestoneProgressItem(milestone)),
      };
    });

    return {
      data: projects,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async getById(tenantId: string, id: string) {
    let project = await prisma.project.findFirst({
      where: { 
        tenantId, 
        deletedAt: null,
        ...(id && id !== 'default' && id !== 'buildco' ? { id } : {})
      },
      include: {
        customer: true,
        milestones: { orderBy: { dueDate: 'asc' } },
        tasks: { orderBy: { createdAt: 'desc' }, take: 20 },
        members: { include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } } },
      },
    });

    if (!project) throw AppError.notFound('Project');

    return project;
  }

  static async create(tenantId: string, data: any) {
    let validCustomerId: string | undefined = undefined;
    if (data.customerId) {
      const cust = await prisma.crmCustomer.findUnique({ where: { id: data.customerId } });
      if (cust) validCustomerId = cust.id;
    }

    let validManagerId: string | undefined = undefined;
    if (data.managerId) {
      const mgr = await prisma.user.findUnique({ where: { id: data.managerId } });
      if (mgr) validManagerId = mgr.id;
    }

    const projectCode = data.code || `PRJ-${Math.floor(100 + Math.random() * 900)}`;

    return prisma.project.create({
      data: {
        name: data.name || 'New Project',
        code: projectCode,
        description: data.description || undefined,
        clientName: data.clientName || undefined,
        location: data.location || undefined,
        budget: data.budget ? Number(data.budget) : 0,
        estimatedCost: data.estimatedCost ? Number(data.estimatedCost) : 0,
        status: data.status || 'PLANNING',
        priority: data.priority || 'MEDIUM',
        risk: data.risk || 'LOW',
        startDate: data.startDate ? new Date(data.startDate) : new Date(),
        endDate: data.endDate ? new Date(data.endDate) : undefined,
        tenantId,
        customerId: validCustomerId,
        managerId: validManagerId,
      },
    });
  }

  static async update(tenantId: string, id: string, data: any) {
    await this.getById(tenantId, id);

    return prisma.project.update({
      where: { id },
      data: {
        ...data,
        startDate: data.startDate ? new Date(data.startDate) : undefined,
        endDate: data.endDate ? new Date(data.endDate) : undefined,
      },
    });
  }

  static async delete(tenantId: string, id: string) {
    await this.getById(tenantId, id);
    return prisma.project.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  // Milestones
  static async listMilestones(tenantId: string, projectId: string) {
    await this.getById(tenantId, projectId);
    return prisma.projectMilestone.findMany({
      where: { projectId, tenantId },
      orderBy: { dueDate: 'asc' },
    });
  }

  static async createMilestone(tenantId: string, data: any) {
    await this.getById(tenantId, data.projectId);
    const milestone = await prisma.projectMilestone.create({
      data: {
        ...data,
        dueDate: data.dueDate ? new Date(data.dueDate) : new Date(),
        tenantId,
      },
    });

    await this.syncProjectProgressFromMilestones(tenantId, data.projectId);
    return milestone;
  }

  static async updateMilestone(tenantId: string, id: string, data: any) {
    const milestone = await prisma.projectMilestone.findFirst({ where: { id, tenantId } });
    if (!milestone) throw AppError.notFound('Milestone');

    const updated = await prisma.projectMilestone.update({
      where: { id },
      data: {
        ...data,
        dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
        completedAt:
          data.status === 'COMPLETED'
            ? (milestone.completedAt || new Date())
            : data.status
              ? null
              : undefined,
      },
    });

    await this.syncProjectProgressFromMilestones(tenantId, updated.projectId);
    return updated;
  }

  static async completeMilestone(tenantId: string, id: string) {
    const milestone = await prisma.projectMilestone.findFirst({ where: { id, tenantId } });
    if (!milestone) throw AppError.notFound('Milestone');

    const updated = await prisma.projectMilestone.update({
      where: { id },
      data: { status: 'COMPLETED', completedAt: new Date() },
    });

    await this.syncProjectProgressFromMilestones(tenantId, updated.projectId);
    return updated;
  }

  private static async syncProjectProgressFromMilestones(tenantId: string, projectId: string) {
    const milestones = await prisma.projectMilestone.findMany({
      where: { tenantId, projectId },
      select: { status: true },
    });

    await prisma.project.update({
      where: { id: projectId },
      data: { progress: this.calculateMilestoneProgress(milestones) },
    });
  }

  // Tasks
  static async listTasks(tenantId: string, projectId: string, params: { status?: string; assigneeId?: string }) {
    await this.getById(tenantId, projectId);

    const where: Prisma.ProjectTaskWhereInput = { projectId, tenantId };
    if (params.status) where.status = params.status;
    if (params.assigneeId) where.assigneeId = params.assigneeId;

    return prisma.projectTask.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { assignee: { select: { id: true, firstName: true, lastName: true, email: true } } },
    });
  }

  static async createTask(tenantId: string, data: any) {
    await this.getById(tenantId, data.projectId);
    return prisma.projectTask.create({
      data: {
        ...data,
        startDate: data.startDate ? new Date(data.startDate) : undefined,
        endDate: data.endDate ? new Date(data.endDate) : undefined,
        tenantId,
      },
    });
  }

  static async updateTask(tenantId: string, id: string, data: any) {
    const task = await prisma.projectTask.findFirst({ where: { id, tenantId } });
    if (!task) throw AppError.notFound('Task');

    return prisma.projectTask.update({
      where: { id },
      data: {
        ...data,
        startDate: data.startDate ? new Date(data.startDate) : undefined,
        endDate: data.endDate ? new Date(data.endDate) : undefined,
      },
    });
  }

  static async deleteTask(tenantId: string, id: string) {
    const task = await prisma.projectTask.findFirst({ where: { id, tenantId } });
    if (!task) throw AppError.notFound('Task');

    return prisma.projectTask.delete({
      where: { id },
    });
  }

  // Members
  static async listMembers(tenantId: string, projectId: string) {
    await this.getById(tenantId, projectId);
    return prisma.projectMember.findMany({
      where: { projectId, tenantId },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });
  }

  static async addMember(tenantId: string, data: any) {
    await this.getById(tenantId, data.projectId);

    const existing = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: { projectId: data.projectId, userId: data.userId },
      },
    });

    if (existing) throw AppError.badRequest('User is already a member of this project');

    return prisma.projectMember.create({
      data: {
        ...data,
        tenantId,
      },
    });
  }

  static async removeMember(tenantId: string, projectId: string, userId: string) {
    await this.getById(tenantId, projectId);

    return prisma.projectMember.delete({
      where: {
        projectId_userId: { projectId, userId },
      },
    });
  }

  // BOQ
  private static async getProjectForBoq(tenantId: string, projectId: string) {
    let project = await prisma.project.findFirst({
      where: { id: projectId, tenantId, deletedAt: null },
    });

    if (!project && this.isAuthBypassEnabled()) {
      project = await prisma.project.findFirst({
        where: { id: projectId, deletedAt: null },
      });
    }

    if (!project) throw AppError.notFound('Project');
    return project;
  }

  private static boqItemWhere(tenantId: string, id: string): Prisma.BoqItemWhereInput {
    return {
      id,
      deletedAt: null,
      ...(this.isAuthBypassEnabled() ? {} : { tenantId }),
    };
  }

  static async listBoq(tenantId: string, projectId: string) {
    const project = await this.getProjectForBoq(tenantId, projectId);
    return prisma.boqItem.findMany({
      where: { projectId: project.id, tenantId: project.tenantId, deletedAt: null },
      orderBy: { code: 'asc' },
    });
  }

  private static calculateBoqTotal(data: any): number {
    const qty = Number(data.quantity || 0);
    const rate = Number(data.rate || 0);
    const materialCost = Number(data.materialCost || 0);
    const laborCost = Number(data.laborCost || 0);
    const equipmentCost = Number(data.equipmentCost || 0);
    const subcontractCost = Number(data.subcontractCost || 0);
    const taxes = Number(data.taxes || 0);
    return qty * rate + materialCost + laborCost + equipmentCost + subcontractCost + taxes;
  }

  private static async updateProjectBoqBudget(projectId: string) {
    const approvedItems = await prisma.boqItem.findMany({
      where: { projectId, deletedAt: null, status: 'APPROVED' },
    });

    const totalApprovedBoqCost = approvedItems.reduce((sum, item) => sum + Number(item.total || 0), 0);

    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) return;

    const currentBudget = Number(project.budget || 0);
    const newBudget = Math.max(currentBudget, totalApprovedBoqCost);

    await prisma.project.update({
      where: { id: projectId },
      data: { 
        estimatedCost: totalApprovedBoqCost,
        budget: newBudget
      },
    });
  }

  static async createBoq(tenantId: string, data: any) {
    const project = await this.getProjectForBoq(tenantId, data.projectId);
    const total = this.calculateBoqTotal(data);

    return prisma.boqItem.create({
      data: {
        ...data,
        projectId: project.id,
        total,
        tenantId: project.tenantId,
        status: data.status || 'PENDING',
      },
    });
  }

  static async updateBoq(tenantId: string, id: string, data: any) {
    const boq = await prisma.boqItem.findFirst({ where: this.boqItemWhere(tenantId, id) });
    if (!boq) throw AppError.notFound('BOQ Item');

    const mergedData = { ...boq, ...data };
    const total = this.calculateBoqTotal(mergedData);

    const updated = await prisma.boqItem.update({
      where: { id },
      data: { ...data, total },
    });

    if (updated.status === 'APPROVED' || boq.status === 'APPROVED') {
      await this.updateProjectBoqBudget(updated.projectId);
    }

    return updated;
  }

  static async deleteBoq(tenantId: string, id: string) {
    const boq = await prisma.boqItem.findFirst({ where: this.boqItemWhere(tenantId, id) });
    if (!boq) throw AppError.notFound('BOQ Item');

    const deleted = await prisma.boqItem.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    if (deleted.status === 'APPROVED') {
      await this.updateProjectBoqBudget(deleted.projectId);
    }

    return deleted;
  }

  static async approveBoq(tenantId: string, id: string) {
    const boq = await prisma.boqItem.findFirst({ where: this.boqItemWhere(tenantId, id) });
    if (!boq) throw AppError.notFound('BOQ Item');

    const updated = await prisma.boqItem.update({
      where: { id },
      data: { status: 'APPROVED' },
    });

    await this.updateProjectBoqBudget(updated.projectId);
    return updated;
  }

  static async rejectBoq(tenantId: string, id: string) {
    const boq = await prisma.boqItem.findFirst({ where: this.boqItemWhere(tenantId, id) });
    if (!boq) throw AppError.notFound('BOQ Item');

    const updated = await prisma.boqItem.update({
      where: { id },
      data: { status: 'REJECTED' },
    });

    if (boq.status === 'APPROVED') {
      await this.updateProjectBoqBudget(updated.projectId);
    }

    return updated;
  }

  // Estimation
  static async getEstimation(tenantId: string, projectId: string) {
    await this.getById(tenantId, projectId);
    await this.ensureProjectSubmoduleTables();
    const rows = await prisma.$queryRaw<any[]>`
      SELECT
        id,
        tenant_id AS "tenantId",
        project_id AS "projectId",
        material_cost AS "materialCost",
        labour_cost AS "labourCost",
        equipment_cost AS "equipmentCost",
        transport_cost AS "transportCost",
        overhead_cost AS "overheadCost",
        profit_margin AS "profitMargin",
        subtotal,
        grand_total AS "grandTotal",
        status,
        approved_at AS "approvedAt",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      FROM project_estimations
      WHERE tenant_id = ${tenantId} AND project_id = ${projectId}
      LIMIT 1
    `;

    return rows[0] || null;
  }

  static async upsertEstimation(tenantId: string, projectId: string, data: any) {
    await this.getById(tenantId, projectId);
    await this.ensureProjectSubmoduleTables();

    const materialCost = Number(data.materialCost || 0);
    const labourCost = Number(data.labourCost || 0);
    const equipmentCost = Number(data.equipmentCost || 0);
    const transportCost = Number(data.transportCost || 0);
    const overheadCost = Number(data.overheadCost || 0);
    const profitMargin = Number(data.profitMargin || 0);
    const subtotal = materialCost + labourCost + equipmentCost + transportCost + overheadCost;
    const grandTotal = subtotal + (subtotal * profitMargin) / 100;
    const status = data.status || 'DRAFT';

    const rows = await prisma.$queryRaw<any[]>`
      INSERT INTO project_estimations (
        id, tenant_id, project_id, material_cost, labour_cost, equipment_cost,
        transport_cost, overhead_cost, profit_margin, subtotal, grand_total,
        status, approved_at, created_at, updated_at
      )
      VALUES (
        ${randomUUID()}, ${tenantId}, ${projectId}, ${materialCost}, ${labourCost}, ${equipmentCost},
        ${transportCost}, ${overheadCost}, ${profitMargin}, ${subtotal}, ${grandTotal},
        ${status}, ${status === 'APPROVED_BASELINE' ? new Date() : null}, NOW(), NOW()
      )
      ON CONFLICT (tenant_id, project_id)
      DO UPDATE SET
        material_cost = EXCLUDED.material_cost,
        labour_cost = EXCLUDED.labour_cost,
        equipment_cost = EXCLUDED.equipment_cost,
        transport_cost = EXCLUDED.transport_cost,
        overhead_cost = EXCLUDED.overhead_cost,
        profit_margin = EXCLUDED.profit_margin,
        subtotal = EXCLUDED.subtotal,
        grand_total = EXCLUDED.grand_total,
        status = EXCLUDED.status,
        approved_at = CASE WHEN EXCLUDED.status = 'APPROVED_BASELINE' THEN NOW() ELSE project_estimations.approved_at END,
        updated_at = NOW()
      RETURNING
        id,
        tenant_id AS "tenantId",
        project_id AS "projectId",
        material_cost AS "materialCost",
        labour_cost AS "labourCost",
        equipment_cost AS "equipmentCost",
        transport_cost AS "transportCost",
        overhead_cost AS "overheadCost",
        profit_margin AS "profitMargin",
        subtotal,
        grand_total AS "grandTotal",
        status,
        approved_at AS "approvedAt",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
    `;

    await prisma.project.update({
      where: { id: projectId },
      data: { estimatedCost: grandTotal },
    });

    return rows[0];
  }

  // Tenders
  static async listTenders(tenantId: string, projectId: string) {
    await this.getById(tenantId, projectId);
    await this.ensureProjectSubmoduleTables();
    return prisma.$queryRaw<any[]>`
      SELECT
        id,
        tenant_id AS "tenantId",
        project_id AS "projectId",
        reference,
        title,
        boq_category AS "boqCategory",
        closing_date AS "closingDate",
        estimated_budget AS "estimatedBudget",
        status,
        bids,
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      FROM project_tenders
      WHERE tenant_id = ${tenantId} AND project_id = ${projectId} AND deleted_at IS NULL
      ORDER BY created_at DESC
    `;
  }

  static async createTender(tenantId: string, projectId: string, data: any) {
    await this.getById(tenantId, projectId);
    await this.ensureProjectSubmoduleTables();
    const reference = data.reference || `TND-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const bids = data.bids || [];

    const rows = await prisma.$queryRaw<any[]>`
      INSERT INTO project_tenders (
        id, tenant_id, project_id, reference, title, boq_category, closing_date,
        estimated_budget, status, bids, created_at, updated_at
      )
      VALUES (
        ${randomUUID()}, ${tenantId}, ${projectId}, ${reference}, ${data.title},
        ${data.boqCategory || null}, ${data.closingDate ? new Date(data.closingDate) : null},
        ${Number(data.estimatedBudget || 0)}, ${data.status || 'OPEN'}, ${JSON.stringify(bids)}::jsonb,
        NOW(), NOW()
      )
      RETURNING
        id,
        tenant_id AS "tenantId",
        project_id AS "projectId",
        reference,
        title,
        boq_category AS "boqCategory",
        closing_date AS "closingDate",
        estimated_budget AS "estimatedBudget",
        status,
        bids,
        created_at AS "createdAt",
        updated_at AS "updatedAt"
    `;

    return rows[0];
  }

  static async updateTender(tenantId: string, id: string, data: any) {
    await this.ensureProjectSubmoduleTables();
    const existing = await prisma.$queryRaw<any[]>`
      SELECT * FROM project_tenders WHERE id = ${id} AND tenant_id = ${tenantId} AND deleted_at IS NULL LIMIT 1
    `;
    if (!existing[0]) throw AppError.notFound('Tender');

    const current = existing[0];
    const rows = await prisma.$queryRaw<any[]>`
      UPDATE project_tenders
      SET
        reference = ${data.reference ?? current.reference},
        title = ${data.title ?? current.title},
        boq_category = ${data.boqCategory ?? current.boq_category},
        closing_date = ${data.closingDate ? new Date(data.closingDate) : current.closing_date},
        estimated_budget = ${data.estimatedBudget !== undefined ? Number(data.estimatedBudget) : Number(current.estimated_budget || 0)},
        status = ${data.status ?? current.status},
        bids = ${JSON.stringify(data.bids ?? current.bids ?? [])}::jsonb,
        updated_at = NOW()
      WHERE id = ${id} AND tenant_id = ${tenantId}
      RETURNING
        id,
        tenant_id AS "tenantId",
        project_id AS "projectId",
        reference,
        title,
        boq_category AS "boqCategory",
        closing_date AS "closingDate",
        estimated_budget AS "estimatedBudget",
        status,
        bids,
        created_at AS "createdAt",
        updated_at AS "updatedAt"
    `;

    return rows[0];
  }

  static async getDashboardStats(tenantId: string) {
    const [projectsByStatus, totalBudgetRes, actualCostRes, tasksSummary] = await Promise.all([
      prisma.project.groupBy({
        by: ['status'],
        where: { tenantId, deletedAt: null },
        _count: { _all: true },
      }),
      prisma.project.aggregate({
        where: { tenantId, deletedAt: null },
        _sum: { budget: true },
      }),
      prisma.project.aggregate({
        where: { tenantId, deletedAt: null },
        _sum: { actualCost: true },
      }),
      prisma.projectTask.groupBy({
        by: ['status'],
        where: { tenantId },
        _count: { _all: true },
      }),
    ]);

    const statusCounts = projectsByStatus.reduce((acc, curr) => {
      acc[curr.status] = curr._count._all;
      return acc;
    }, {} as Record<string, number>);

    const taskCounts = tasksSummary.reduce((acc, curr) => {
      acc[curr.status] = curr._count._all;
      return acc;
    }, {} as Record<string, number>);

    return {
      statusCounts,
      totalBudget: Number(totalBudgetRes._sum?.budget || 0),
      totalActualCost: Number(actualCostRes._sum?.actualCost || 0),
      taskCounts,
    };
  }
}
