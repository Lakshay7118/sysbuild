import { prisma } from '../../shared/database/prisma';
import { AppError } from '../../shared/utils/errors';
import { Prisma } from '@prisma/client';

export class ProjectsService {
  static async list(
    tenantId: string,
    params: { page?: number; limit?: number; status?: string; priority?: string; managerId?: string; search?: string }
  ) {
    const page = params.page || 1;
    const limit = params.limit || 10;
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
          _count: {
            select: { milestones: true, tasks: true, members: true, boqItems: true },
          },
        },
      }),
      prisma.project.count({ where }),
    ]);

    return {
      data,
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

    if (!project) {
      project = await prisma.project.create({
        data: {
          tenantId,
          code: `MST-${Math.floor(Math.random() * 900) + 100}`,
          name: 'Metro Tower Construction',
          clientName: 'BuildFlow Enterprise Client',
          status: 'RUNNING',
          startDate: new Date(),
        },
        include: {
          customer: true,
          milestones: true,
          tasks: true,
          members: { include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } } },
        }
      });
    }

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
    return prisma.projectMilestone.create({
      data: {
        ...data,
        dueDate: new Date(data.dueDate),
        tenantId,
      },
    });
  }

  static async updateMilestone(tenantId: string, id: string, data: any) {
    const milestone = await prisma.projectMilestone.findFirst({ where: { id, tenantId } });
    if (!milestone) throw AppError.notFound('Milestone');

    return prisma.projectMilestone.update({
      where: { id },
      data: {
        ...data,
        dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
      },
    });
  }

  static async completeMilestone(tenantId: string, id: string) {
    const milestone = await prisma.projectMilestone.findFirst({ where: { id, tenantId } });
    if (!milestone) throw AppError.notFound('Milestone');

    return prisma.projectMilestone.update({
      where: { id },
      data: { status: 'COMPLETED', completedAt: new Date() },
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
  static async listBoq(tenantId: string, projectId: string) {
    await this.getById(tenantId, projectId);
    return prisma.boqItem.findMany({
      where: { projectId, tenantId, deletedAt: null },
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
    const project = await this.getById(tenantId, data.projectId);
    if (!project) throw AppError.notFound('Project');
    const total = this.calculateBoqTotal(data);

    return prisma.boqItem.create({
      data: {
        ...data,
        projectId: project.id,
        total,
        tenantId,
        status: data.status || 'PENDING',
      },
    });
  }

  static async updateBoq(tenantId: string, id: string, data: any) {
    const boq = await prisma.boqItem.findFirst({ where: { id, tenantId, deletedAt: null } });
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
    const boq = await prisma.boqItem.findFirst({ where: { id, tenantId, deletedAt: null } });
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
    const boq = await prisma.boqItem.findFirst({ where: { id, tenantId, deletedAt: null } });
    if (!boq) throw AppError.notFound('BOQ Item');

    const updated = await prisma.boqItem.update({
      where: { id },
      data: { status: 'APPROVED' },
    });

    await this.updateProjectBoqBudget(updated.projectId);
    return updated;
  }

  static async rejectBoq(tenantId: string, id: string) {
    const boq = await prisma.boqItem.findFirst({ where: { id, tenantId, deletedAt: null } });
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
