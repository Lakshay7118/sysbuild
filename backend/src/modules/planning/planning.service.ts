import { prisma } from '../../shared/database/prisma';
import { AppError } from '../../shared/utils/errors';

export class PlanningService {
  static async listTasks(tenantId: string, projectId?: string, status?: string, startDate?: Date, endDate?: Date) {
    const where: any = { tenantId };
    if (projectId) where.projectId = projectId;
    if (status) where.status = status;
    if (startDate || endDate) {
      where.startDate = {};
      if (startDate) where.startDate.gte = startDate;
      if (endDate) where.startDate.lte = endDate;
    }
    return prisma.scheduleTask.findMany({ where, orderBy: { startDate: 'asc' } });
  }

  static async createTask(tenantId: string, data: any) {
    return prisma.scheduleTask.create({
      data: {
        ...data,
        tenantId,
        dependencies: data.dependencies || [],
      },
    });
  }

  static async getTask(tenantId: string, id: string) {
    const task = await prisma.scheduleTask.findFirst({
      where: { id, tenantId },
    });
    if (!task) throw AppError.notFound('Schedule task');
    return task;
  }

  static async updateTask(tenantId: string, id: string, data: any) {
    const task = await prisma.scheduleTask.findFirst({ where: { id, tenantId } });
    if (!task) throw AppError.notFound('Schedule task');

    return prisma.scheduleTask.update({
      where: { id },
      data,
    });
  }

  static async deleteTask(tenantId: string, id: string) {
    const task = await prisma.scheduleTask.findFirst({ where: { id, tenantId } });
    if (!task) throw AppError.notFound('Schedule task');
    await prisma.scheduleTask.delete({ where: { id } });
    return { success: true };
  }

  static async getGanttData(tenantId: string, projectId: string) {
    const tasks = await prisma.scheduleTask.findMany({
      where: { tenantId, projectId },
      orderBy: { startDate: 'asc' },
    });
    return tasks;
  }
}
