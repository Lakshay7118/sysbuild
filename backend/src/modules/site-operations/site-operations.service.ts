import { prisma } from '../../shared/database/prisma';
import { AppError } from '../../shared/utils/errors';

export class SiteOperationsService {
  private static async ensureProject(tenantId: string, projectId?: string) {
    if (!projectId) return;
    const project = await prisma.project.findFirst({
      where: { id: projectId, tenantId, deletedAt: null },
      select: { id: true },
    });

    if (!project) {
      throw AppError.badRequest('A valid project for the active tenant is required');
    }
  }

  private static async resolveActorId(tenantId: string, requestedUserId: string) {
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { id: requestedUserId },
          { memberships: { some: { tenantId } } },
        ],
      },
      select: { id: true },
    });

    if (!user) {
      throw AppError.badRequest('A valid site operations user is required');
    }

    return user.id;
  }

  static async listSiteLogs(tenantId: string, projectId?: string, startDate?: Date, endDate?: Date) {
    const where: any = { tenantId };
    if (projectId) where.projectId = projectId;
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = startDate;
      if (endDate) where.date.lte = endDate;
    }
    return prisma.siteLog.findMany({ where, orderBy: { date: 'desc' } });
  }

  static async createSiteLog(tenantId: string, data: any) {
    await this.ensureProject(tenantId, data.projectId);
    return prisma.siteLog.create({
      data: { ...data, tenantId },
    });
  }

  static async updateSiteLog(tenantId: string, id: string, data: any) {
    const log = await prisma.siteLog.findFirst({ where: { id, tenantId } });
    if (!log) throw AppError.notFound('Site log');
    await this.ensureProject(tenantId, data.projectId);
    return prisma.siteLog.update({ where: { id }, data });
  }

  static async getSiteLog(tenantId: string, id: string) {
    const log = await prisma.siteLog.findFirst({ where: { id, tenantId } });
    if (!log) throw AppError.notFound('Site log');
    return log;
  }

  // Issue Tickets
  static async listIssueTickets(tenantId: string, projectId?: string, status?: string, severity?: string) {
    const where: any = { tenantId };
    if (projectId) where.projectId = projectId;
    if (status) where.status = status;
    if (severity) where.severity = severity;
    return prisma.issueTicket.findMany({ where, orderBy: { createdAt: 'desc' }, include: { loggedBy: true } });
  }

  static async createIssueTicket(tenantId: string, loggedById: string, data: any) {
    const actorId = await this.resolveActorId(tenantId, loggedById);
    await this.ensureProject(tenantId, data.projectId);

    return prisma.issueTicket.create({
      data: { ...data, tenantId, loggedById: actorId, status: 'OPEN' },
      include: { loggedBy: true },
    });
  }

  static async updateIssueTicket(tenantId: string, id: string, data: any) {
    const issue = await prisma.issueTicket.findFirst({ where: { id, tenantId } });
    if (!issue) throw AppError.notFound('Issue ticket');
    await this.ensureProject(tenantId, data.projectId);
    return prisma.issueTicket.update({ where: { id }, data });
  }

  static async getIssueTicket(tenantId: string, id: string) {
    const issue = await prisma.issueTicket.findFirst({ where: { id, tenantId }, include: { loggedBy: true } });
    if (!issue) throw AppError.notFound('Issue ticket');
    return issue;
  }

  static async resolveIssueTicket(tenantId: string, id: string, resolution: string) {
    const issue = await prisma.issueTicket.findFirst({ where: { id, tenantId } });
    if (!issue) throw AppError.notFound('Issue ticket');
    return prisma.issueTicket.update({
      where: { id },
      data: { status: 'RESOLVED', resolution, resolvedAt: new Date() },
    });
  }

  // Inspections
  static async listInspections(tenantId: string, projectId?: string, status?: string) {
    const where: any = { tenantId };
    if (projectId) where.projectId = projectId;
    if (status) where.status = status;
    return prisma.inspection.findMany({ where, orderBy: { scheduledAt: 'desc' }, include: { inspector: true } });
  }

  static async createInspection(tenantId: string, inspectorId: string, data: any) {
    const actorId = await this.resolveActorId(tenantId, inspectorId);
    await this.ensureProject(tenantId, data.projectId);

    return prisma.inspection.create({
      data: { ...data, tenantId, inspectorId: actorId, status: 'SCHEDULED' },
      include: { inspector: true },
    });
  }

  static async updateInspection(tenantId: string, id: string, data: any) {
    const inspection = await prisma.inspection.findFirst({ where: { id, tenantId } });
    if (!inspection) throw AppError.notFound('Inspection');
    await this.ensureProject(tenantId, data.projectId);
    return prisma.inspection.update({ where: { id }, data });
  }

  static async getInspection(tenantId: string, id: string) {
    const inspection = await prisma.inspection.findFirst({ where: { id, tenantId }, include: { inspector: true } });
    if (!inspection) throw AppError.notFound('Inspection');
    return inspection;
  }

  static async completeInspection(tenantId: string, id: string, data: any) {
    const inspection = await prisma.inspection.findFirst({ where: { id, tenantId } });
    if (!inspection) throw AppError.notFound('Inspection');
    return prisma.inspection.update({
      where: { id },
      data: { ...data, status: 'COMPLETED', completedAt: new Date() },
    });
  }

  static async getDashboardStats(tenantId: string) {
    const [openIssues, safetyLogs, recentLogs] = await Promise.all([
      prisma.issueTicket.count({ where: { tenantId, status: 'OPEN' } }),
      prisma.siteLog.findMany({
        where: { tenantId, safetyScore: { not: undefined } },
        orderBy: { date: 'desc' },
        take: 10,
        select: { safetyScore: true },
      }),
      prisma.siteLog.findMany({ where: { tenantId }, orderBy: { date: 'desc' }, take: 5 }),
    ]);

    const avgSafetyScore = safetyLogs.length
      ? safetyLogs.reduce((acc: number, log: any) => acc + (log.safetyScore || 0), 0) / safetyLogs.length
      : null;

    return { openIssues, avgSafetyScore, recentLogs };
  }
}
