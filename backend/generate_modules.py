import os

base_dir = r"f:\build_flow_erp\backend\src\modules"

files = {
    # ------------------- SITE OPERATIONS -------------------
    r"site-operations\site-operations.schema.ts": """import { z } from 'zod';

export const createSiteLogSchema = z.object({
  projectId: z.string().uuid(),
  date: z.string().datetime().or(z.date()),
  weather: z.string().optional(),
  progressDescription: z.string().min(1),
  laborCount: z.number().int().nonnegative().optional(),
  status: z.string().optional(),
  safetyScore: z.number().min(0).max(100).optional(),
  machineryStatus: z.string().optional(),
  notes: z.string().optional(),
});

export const updateSiteLogSchema = createSiteLogSchema.partial();

export const createIssueTicketSchema = z.object({
  projectId: z.string().uuid(),
  title: z.string().min(1),
  description: z.string().optional(),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
});

export const updateIssueTicketSchema = createIssueTicketSchema.partial().extend({
  resolution: z.string().optional(),
  status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']).optional(),
});

export const createInspectionSchema = z.object({
  projectId: z.string().uuid(),
  title: z.string().min(1),
  type: z.string().optional(),
  scheduledAt: z.string().datetime().or(z.date()),
  findings: z.string().optional(),
  score: z.number().min(0).max(100).optional(),
});

export const updateInspectionSchema = createInspectionSchema.partial();
""",
    r"site-operations\site-operations.service.ts": """import { db } from '../../shared/db';
import { AppError } from '../../shared/errors';

export class SiteOperationsService {
  static async listSiteLogs(tenantId: string, projectId?: string, startDate?: Date, endDate?: Date) {
    const where: any = { tenantId };
    if (projectId) where.projectId = projectId;
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = startDate;
      if (endDate) where.date.lte = endDate;
    }
    return db.siteLog.findMany({ where, orderBy: { date: 'desc' } });
  }

  static async createSiteLog(tenantId: string, data: any) {
    return db.siteLog.create({
      data: { ...data, tenantId }
    });
  }

  static async updateSiteLog(tenantId: string, id: string, data: any) {
    const log = await db.siteLog.findFirst({ where: { id, tenantId } });
    if (!log) throw new AppError('Site log not found', 404);
    return db.siteLog.update({ where: { id }, data });
  }

  static async getSiteLog(tenantId: string, id: string) {
    const log = await db.siteLog.findFirst({ where: { id, tenantId } });
    if (!log) throw new AppError('Site log not found', 404);
    return log;
  }

  // Issue Tickets
  static async listIssueTickets(tenantId: string, projectId?: string, status?: string, severity?: string) {
    const where: any = { tenantId };
    if (projectId) where.projectId = projectId;
    if (status) where.status = status;
    if (severity) where.severity = severity;
    return db.issueTicket.findMany({ where, orderBy: { createdAt: 'desc' } });
  }

  static async createIssueTicket(tenantId: string, loggedById: string, data: any) {
    return db.issueTicket.create({
      data: { ...data, tenantId, loggedById, status: 'OPEN' }
    });
  }

  static async updateIssueTicket(tenantId: string, id: string, data: any) {
    const issue = await db.issueTicket.findFirst({ where: { id, tenantId } });
    if (!issue) throw new AppError('Issue ticket not found', 404);
    return db.issueTicket.update({ where: { id }, data });
  }

  static async getIssueTicket(tenantId: string, id: string) {
    const issue = await db.issueTicket.findFirst({ where: { id, tenantId } });
    if (!issue) throw new AppError('Issue ticket not found', 404);
    return issue;
  }

  static async resolveIssueTicket(tenantId: string, id: string, resolution: string) {
    const issue = await db.issueTicket.findFirst({ where: { id, tenantId } });
    if (!issue) throw new AppError('Issue ticket not found', 404);
    return db.issueTicket.update({
      where: { id },
      data: { status: 'RESOLVED', resolution, resolvedAt: new Date() }
    });
  }

  // Inspections
  static async listInspections(tenantId: string, projectId?: string, status?: string) {
    const where: any = { tenantId };
    if (projectId) where.projectId = projectId;
    if (status) where.status = status;
    return db.inspection.findMany({ where, orderBy: { scheduledAt: 'desc' } });
  }

  static async createInspection(tenantId: string, data: any) {
    return db.inspection.create({
      data: { ...data, tenantId, status: 'SCHEDULED' }
    });
  }

  static async updateInspection(tenantId: string, id: string, data: any) {
    const inspection = await db.inspection.findFirst({ where: { id, tenantId } });
    if (!inspection) throw new AppError('Inspection not found', 404);
    return db.inspection.update({ where: { id }, data });
  }

  static async getInspection(tenantId: string, id: string) {
    const inspection = await db.inspection.findFirst({ where: { id, tenantId } });
    if (!inspection) throw new AppError('Inspection not found', 404);
    return inspection;
  }

  static async completeInspection(tenantId: string, id: string, data: any) {
    const inspection = await db.inspection.findFirst({ where: { id, tenantId } });
    if (!inspection) throw new AppError('Inspection not found', 404);
    return db.inspection.update({
      where: { id },
      data: { ...data, status: 'COMPLETED', completedAt: new Date() }
    });
  }

  static async getDashboardStats(tenantId: string) {
    const [openIssues, safetyLogs, recentLogs] = await Promise.all([
      db.issueTicket.count({ where: { tenantId, status: 'OPEN' } }),
      db.siteLog.findMany({
        where: { tenantId, safetyScore: { not: null } },
        orderBy: { date: 'desc' },
        take: 10,
        select: { safetyScore: true }
      }),
      db.siteLog.findMany({ where: { tenantId }, orderBy: { date: 'desc' }, take: 5 })
    ]);
    const avgSafetyScore = safetyLogs.length ? (safetyLogs.reduce((acc, log) => acc + (log.safetyScore || 0), 0) / safetyLogs.length) : null;
    return { openIssues, avgSafetyScore, recentLogs };
  }
}
""",
    r"site-operations\site-operations.controller.ts": """import { Request, Response, NextFunction } from 'express';
import { SiteOperationsService } from './site-operations.service';
import {
  createSiteLogSchema,
  updateSiteLogSchema,
  createIssueTicketSchema,
  updateIssueTicketSchema,
  createInspectionSchema,
  updateInspectionSchema
} from './site-operations.schema';

export class SiteOperationsController {
  // Site Logs
  static async listLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const { projectId, startDate, endDate } = req.query as any;
      const logs = await SiteOperationsService.listSiteLogs(
        req.user!.tenantId,
        projectId,
        startDate ? new Date(startDate) : undefined,
        endDate ? new Date(endDate) : undefined
      );
      res.json({ success: true, data: logs });
    } catch (error) { next(error); }
  }

  static async createLog(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createSiteLogSchema.parse(req.body);
      const log = await SiteOperationsService.createSiteLog(req.user!.tenantId, data);
      res.status(201).json({ success: true, data: log });
    } catch (error) { next(error); }
  }

  static async getLog(req: Request, res: Response, next: NextFunction) {
    try {
      const log = await SiteOperationsService.getSiteLog(req.user!.tenantId, req.params.id);
      res.json({ success: true, data: log });
    } catch (error) { next(error); }
  }

  static async updateLog(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateSiteLogSchema.parse(req.body);
      const log = await SiteOperationsService.updateSiteLog(req.user!.tenantId, req.params.id, data);
      res.json({ success: true, data: log });
    } catch (error) { next(error); }
  }

  // Issue Tickets
  static async listIssues(req: Request, res: Response, next: NextFunction) {
    try {
      const { projectId, status, severity } = req.query as any;
      const issues = await SiteOperationsService.listIssueTickets(req.user!.tenantId, projectId, status, severity);
      res.json({ success: true, data: issues });
    } catch (error) { next(error); }
  }

  static async createIssue(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createIssueTicketSchema.parse(req.body);
      const issue = await SiteOperationsService.createIssueTicket(req.user!.tenantId, req.user!.id, data);
      res.status(201).json({ success: true, data: issue });
    } catch (error) { next(error); }
  }

  static async getIssue(req: Request, res: Response, next: NextFunction) {
    try {
      const issue = await SiteOperationsService.getIssueTicket(req.user!.tenantId, req.params.id);
      res.json({ success: true, data: issue });
    } catch (error) { next(error); }
  }

  static async updateIssue(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateIssueTicketSchema.parse(req.body);
      const issue = await SiteOperationsService.updateIssueTicket(req.user!.tenantId, req.params.id, data);
      res.json({ success: true, data: issue });
    } catch (error) { next(error); }
  }

  static async resolveIssue(req: Request, res: Response, next: NextFunction) {
    try {
      const { resolution } = req.body;
      const issue = await SiteOperationsService.resolveIssueTicket(req.user!.tenantId, req.params.id, resolution);
      res.json({ success: true, data: issue });
    } catch (error) { next(error); }
  }

  // Inspections
  static async listInspections(req: Request, res: Response, next: NextFunction) {
    try {
      const { projectId, status } = req.query as any;
      const inspections = await SiteOperationsService.listInspections(req.user!.tenantId, projectId, status);
      res.json({ success: true, data: inspections });
    } catch (error) { next(error); }
  }

  static async createInspection(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createInspectionSchema.parse(req.body);
      const inspection = await SiteOperationsService.createInspection(req.user!.tenantId, data);
      res.status(201).json({ success: true, data: inspection });
    } catch (error) { next(error); }
  }

  static async getInspection(req: Request, res: Response, next: NextFunction) {
    try {
      const inspection = await SiteOperationsService.getInspection(req.user!.tenantId, req.params.id);
      res.json({ success: true, data: inspection });
    } catch (error) { next(error); }
  }

  static async updateInspection(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateInspectionSchema.parse(req.body);
      const inspection = await SiteOperationsService.updateInspection(req.user!.tenantId, req.params.id, data);
      res.json({ success: true, data: inspection });
    } catch (error) { next(error); }
  }

  static async completeInspection(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateInspectionSchema.parse(req.body);
      const inspection = await SiteOperationsService.completeInspection(req.user!.tenantId, req.params.id, data);
      res.json({ success: true, data: inspection });
    } catch (error) { next(error); }
  }

  static async getDashboard(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await SiteOperationsService.getDashboardStats(req.user!.tenantId);
      res.json({ success: true, data: stats });
    } catch (error) { next(error); }
  }
}
""",
    r"site-operations\site-operations.routes.ts": """import { Router } from 'express';
import { SiteOperationsController } from './site-operations.controller';
import { requireAuth, requirePermissions } from '../../shared/middleware/auth';

const router = Router();

router.use(requireAuth);
router.use(requirePermissions(['SITE_OPS_READ']));

// Logs
router.get('/logs', SiteOperationsController.listLogs);
router.post('/logs', requirePermissions(['SITE_OPS_WRITE']), SiteOperationsController.createLog);
router.get('/logs/:id', SiteOperationsController.getLog);
router.patch('/logs/:id', requirePermissions(['SITE_OPS_WRITE']), SiteOperationsController.updateLog);

// Issues
router.get('/issues', SiteOperationsController.listIssues);
router.post('/issues', requirePermissions(['SITE_OPS_WRITE']), SiteOperationsController.createIssue);
router.get('/issues/:id', SiteOperationsController.getIssue);
router.patch('/issues/:id', requirePermissions(['SITE_OPS_WRITE']), SiteOperationsController.updateIssue);
router.patch('/issues/:id/resolve', requirePermissions(['SITE_OPS_WRITE']), SiteOperationsController.resolveIssue);

// Inspections
router.get('/inspections', SiteOperationsController.listInspections);
router.post('/inspections', requirePermissions(['SITE_OPS_WRITE']), SiteOperationsController.createInspection);
router.get('/inspections/:id', SiteOperationsController.getInspection);
router.patch('/inspections/:id', requirePermissions(['SITE_OPS_WRITE']), SiteOperationsController.updateInspection);
router.patch('/inspections/:id/complete', requirePermissions(['SITE_OPS_WRITE']), SiteOperationsController.completeInspection);

// Dashboard
router.get('/dashboard', SiteOperationsController.getDashboard);

export const siteOperationsRoutes = router;
""",

    # ------------------- PLANNING -------------------
    r"planning\planning.schema.ts": """import { z } from 'zod';

export const createScheduleTaskSchema = z.object({
  projectId: z.string().uuid(),
  title: z.string().min(1),
  description: z.string().optional(),
  startDate: z.string().datetime().or(z.date()),
  endDate: z.string().datetime().or(z.date()),
  status: z.enum(['TODO', 'IN_PROGRESS', 'DONE', 'BLOCKED']).optional(),
  dependencies: z.array(z.string().uuid()).optional(),
  color: z.string().optional(),
});

export const updateScheduleTaskSchema = createScheduleTaskSchema.partial();
""",
    r"planning\planning.service.ts": """import { db } from '../../shared/db';
import { AppError } from '../../shared/errors';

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
    return db.scheduleTask.findMany({ where, orderBy: { startDate: 'asc' } });
  }

  static async createTask(tenantId: string, data: any) {
    const { dependencies, ...taskData } = data;
    const task = await db.scheduleTask.create({
      data: {
        ...taskData,
        tenantId,
        dependencies: dependencies ? { connect: dependencies.map((id: string) => ({ id })) } : undefined
      },
      include: { dependencies: true }
    });
    return task;
  }

  static async getTask(tenantId: string, id: string) {
    const task = await db.scheduleTask.findFirst({
      where: { id, tenantId },
      include: { dependencies: true }
    });
    if (!task) throw new AppError('Task not found', 404);
    return task;
  }

  static async updateTask(tenantId: string, id: string, data: any) {
    const task = await db.scheduleTask.findFirst({ where: { id, tenantId } });
    if (!task) throw new AppError('Task not found', 404);

    const { dependencies, ...taskData } = data;
    return db.scheduleTask.update({
      where: { id },
      data: {
        ...taskData,
        dependencies: dependencies ? { set: dependencies.map((depId: string) => ({ id: depId })) } : undefined
      },
      include: { dependencies: true }
    });
  }

  static async deleteTask(tenantId: string, id: string) {
    const task = await db.scheduleTask.findFirst({ where: { id, tenantId } });
    if (!task) throw new AppError('Task not found', 404);
    await db.scheduleTask.delete({ where: { id } });
    return { success: true };
  }

  static async getGanttData(tenantId: string, projectId: string) {
    const tasks = await db.scheduleTask.findMany({
      where: { tenantId, projectId },
      include: { dependencies: { select: { id: true } } },
      orderBy: { startDate: 'asc' }
    });
    return tasks.map((t: any) => ({
      ...t,
      dependencies: t.dependencies.map((d: any) => d.id)
    }));
  }
}
""",
    r"planning\planning.controller.ts": """import { Request, Response, NextFunction } from 'express';
import { PlanningService } from './planning.service';
import { createScheduleTaskSchema, updateScheduleTaskSchema } from './planning.schema';

export class PlanningController {
  static async listTasks(req: Request, res: Response, next: NextFunction) {
    try {
      const { projectId, status, startDate, endDate } = req.query as any;
      const tasks = await PlanningService.listTasks(
        req.user!.tenantId,
        projectId,
        status,
        startDate ? new Date(startDate) : undefined,
        endDate ? new Date(endDate) : undefined
      );
      res.json({ success: true, data: tasks });
    } catch (error) { next(error); }
  }

  static async createTask(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createScheduleTaskSchema.parse(req.body);
      const task = await PlanningService.createTask(req.user!.tenantId, data);
      res.status(201).json({ success: true, data: task });
    } catch (error) { next(error); }
  }

  static async getTask(req: Request, res: Response, next: NextFunction) {
    try {
      const task = await PlanningService.getTask(req.user!.tenantId, req.params.id);
      res.json({ success: true, data: task });
    } catch (error) { next(error); }
  }

  static async updateTask(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateScheduleTaskSchema.parse(req.body);
      const task = await PlanningService.updateTask(req.user!.tenantId, req.params.id, data);
      res.json({ success: true, data: task });
    } catch (error) { next(error); }
  }

  static async deleteTask(req: Request, res: Response, next: NextFunction) {
    try {
      await PlanningService.deleteTask(req.user!.tenantId, req.params.id);
      res.json({ success: true, data: null });
    } catch (error) { next(error); }
  }

  static async getGanttData(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await PlanningService.getGanttData(req.user!.tenantId, req.params.projectId);
      res.json({ success: true, data });
    } catch (error) { next(error); }
  }
}
""",
    r"planning\planning.routes.ts": """import { Router } from 'express';
import { PlanningController } from './planning.controller';
import { requireAuth, requirePermissions } from '../../shared/middleware/auth';

const router = Router();

router.use(requireAuth);
router.use(requirePermissions(['PLANNING_READ']));

router.get('/tasks', PlanningController.listTasks);
router.post('/tasks', requirePermissions(['PLANNING_WRITE']), PlanningController.createTask);
router.get('/tasks/:id', PlanningController.getTask);
router.patch('/tasks/:id', requirePermissions(['PLANNING_WRITE']), PlanningController.updateTask);
router.delete('/tasks/:id', requirePermissions(['PLANNING_WRITE']), PlanningController.deleteTask);

router.get('/gantt/:projectId', PlanningController.getGanttData);

export const planningRoutes = router;
""",

    # ------------------- DOCUMENTS -------------------
    r"documents\documents.schema.ts": """import { z } from 'zod';

export const createDocumentSchema = z.object({
  projectId: z.string().uuid().optional(),
  name: z.string().min(1),
  type: z.string().optional(),
  version: z.string().optional(),
  category: z.string().optional(),
  tags: z.array(z.string()).optional(),
  fileUrl: z.string().url().optional(), // In a real app this might come from file upload middleware
});

export const updateDocumentSchema = createDocumentSchema.partial();
""",
    r"documents\documents.service.ts": """import { db } from '../../shared/db';
import { AppError } from '../../shared/errors';

export class DocumentsService {
  static async list(tenantId: string, projectId?: string, type?: string, category?: string, search?: string) {
    const where: any = { tenantId, isDeleted: false };
    if (projectId) where.projectId = projectId;
    if (type) where.type = type;
    if (category) where.category = category;
    if (search) where.name = { contains: search, mode: 'insensitive' };
    return db.document.findMany({ where, orderBy: { createdAt: 'desc' } });
  }

  static async getById(tenantId: string, id: string) {
    const doc = await db.document.findFirst({ where: { id, tenantId, isDeleted: false } });
    if (!doc) throw new AppError('Document not found', 404);
    return doc;
  }

  static async create(tenantId: string, uploadedById: string, data: any) {
    return db.document.create({
      data: { ...data, tenantId, uploadedById, status: 'DRAFT', isDeleted: false }
    });
  }

  static async update(tenantId: string, id: string, data: any) {
    const doc = await db.document.findFirst({ where: { id, tenantId, isDeleted: false } });
    if (!doc) throw new AppError('Document not found', 404);
    return db.document.update({ where: { id }, data });
  }

  static async delete(tenantId: string, id: string) {
    const doc = await db.document.findFirst({ where: { id, tenantId, isDeleted: false } });
    if (!doc) throw new AppError('Document not found', 404);
    return db.document.update({ where: { id }, data: { isDeleted: true, deletedAt: new Date() } });
  }

  static async approve(tenantId: string, id: string, approvedById: string) {
    const doc = await db.document.findFirst({ where: { id, tenantId, isDeleted: false } });
    if (!doc) throw new AppError('Document not found', 404);
    return db.document.update({
      where: { id },
      data: { status: 'APPROVED', approvedById, approvedAt: new Date() }
    });
  }

  static async reject(tenantId: string, id: string) {
    const doc = await db.document.findFirst({ where: { id, tenantId, isDeleted: false } });
    if (!doc) throw new AppError('Document not found', 404);
    return db.document.update({ where: { id }, data: { status: 'REJECTED' } });
  }

  static async getStats(tenantId: string) {
    const docs = await db.document.findMany({ where: { tenantId, isDeleted: false }, select: { type: true, category: true } });
    const byType = docs.reduce((acc: any, doc: any) => {
      const type = doc.type || 'unknown';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {});
    const byCategory = docs.reduce((acc: any, doc: any) => {
      const cat = doc.category || 'unknown';
      acc[cat] = (acc[cat] || 0) + 1;
      return acc;
    }, {});
    return { byType, byCategory, total: docs.length };
  }
}
""",
    r"documents\documents.controller.ts": """import { Request, Response, NextFunction } from 'express';
import { DocumentsService } from './documents.service';
import { createDocumentSchema, updateDocumentSchema } from './documents.schema';

export class DocumentsController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { projectId, type, category, search } = req.query as any;
      const docs = await DocumentsService.list(req.user!.tenantId, projectId, type, category, search);
      res.json({ success: true, data: docs });
    } catch (error) { next(error); }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const doc = await DocumentsService.getById(req.user!.tenantId, req.params.id);
      res.json({ success: true, data: doc });
    } catch (error) { next(error); }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createDocumentSchema.parse(req.body);
      const doc = await DocumentsService.create(req.user!.tenantId, req.user!.id, data);
      res.status(201).json({ success: true, data: doc });
    } catch (error) { next(error); }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateDocumentSchema.parse(req.body);
      const doc = await DocumentsService.update(req.user!.tenantId, req.params.id, data);
      res.json({ success: true, data: doc });
    } catch (error) { next(error); }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      await DocumentsService.delete(req.user!.tenantId, req.params.id);
      res.json({ success: true, data: null });
    } catch (error) { next(error); }
  }

  static async approve(req: Request, res: Response, next: NextFunction) {
    try {
      const doc = await DocumentsService.approve(req.user!.tenantId, req.params.id, req.user!.id);
      res.json({ success: true, data: doc });
    } catch (error) { next(error); }
  }

  static async reject(req: Request, res: Response, next: NextFunction) {
    try {
      const doc = await DocumentsService.reject(req.user!.tenantId, req.params.id);
      res.json({ success: true, data: doc });
    } catch (error) { next(error); }
  }

  static async getStats(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await DocumentsService.getStats(req.user!.tenantId);
      res.json({ success: true, data: stats });
    } catch (error) { next(error); }
  }
}
""",
    r"documents\documents.routes.ts": """import { Router } from 'express';
import { DocumentsController } from './documents.controller';
import { requireAuth, requirePermissions } from '../../shared/middleware/auth';

const router = Router();

router.use(requireAuth);
router.use(requirePermissions(['DOCUMENTS_READ']));

router.get('/', DocumentsController.list);
router.post('/', requirePermissions(['DOCUMENTS_WRITE']), DocumentsController.create);
router.get('/stats', DocumentsController.getStats);
router.get('/:id', DocumentsController.getById);
router.patch('/:id', requirePermissions(['DOCUMENTS_WRITE']), DocumentsController.update);
router.delete('/:id', requirePermissions(['DOCUMENTS_WRITE']), DocumentsController.delete);
router.post('/:id/approve', requirePermissions(['DOCUMENTS_APPROVE']), DocumentsController.approve);
router.post('/:id/reject', requirePermissions(['DOCUMENTS_APPROVE']), DocumentsController.reject);

export const documentsRoutes = router;
""",

    # ------------------- NOTIFICATIONS -------------------
    r"notifications\notifications.schema.ts": """import { z } from 'zod';

export const createNotificationSchema = z.object({
  userId: z.string().uuid(),
  title: z.string().min(1),
  message: z.string().min(1),
  channel: z.string().optional(),
  type: z.string().optional(),
  link: z.string().url().optional(),
  metadata: z.record(z.any()).optional(),
});
""",
    r"notifications\notifications.service.ts": """import { db } from '../../shared/db';
import { AppError } from '../../shared/errors';

export class NotificationsService {
  static async getUserNotifications(tenantId: string, userId: string, filters: { isRead?: boolean, limit?: number, offset?: number }) {
    const where: any = { tenantId, userId };
    if (filters.isRead !== undefined) where.isRead = filters.isRead;
    
    const limit = filters.limit || 20;
    const offset = filters.offset || 0;
    
    const [items, total] = await Promise.all([
      db.notification.findMany({ where, orderBy: { createdAt: 'desc' }, take: limit, skip: offset }),
      db.notification.count({ where })
    ]);
    return { items, total, limit, offset };
  }

  static async markAsRead(tenantId: string, userId: string, notificationId: string) {
    const notification = await db.notification.findFirst({ where: { id: notificationId, tenantId, userId } });
    if (!notification) throw new AppError('Notification not found', 404);
    return db.notification.update({
      where: { id: notificationId },
      data: { isRead: true, readAt: new Date() }
    });
  }

  static async markAllAsRead(tenantId: string, userId: string) {
    return db.notification.updateMany({
      where: { tenantId, userId, isRead: false },
      data: { isRead: true, readAt: new Date() }
    });
  }

  static async getUnreadCount(tenantId: string, userId: string) {
    const count = await db.notification.count({ where: { tenantId, userId, isRead: false } });
    return { count };
  }

  static async createNotification(tenantId: string, data: any) {
    return db.notification.create({
      data: { ...data, tenantId, isRead: false }
    });
  }
}
""",
    r"notifications\notifications.controller.ts": """import { Request, Response, NextFunction } from 'express';
import { NotificationsService } from './notifications.service';

export class NotificationsController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { isRead, limit, offset } = req.query as any;
      const filters = {
        isRead: isRead !== undefined ? isRead === 'true' : undefined,
        limit: limit ? parseInt(limit, 10) : 20,
        offset: offset ? parseInt(offset, 10) : 0,
      };
      const result = await NotificationsService.getUserNotifications(req.user!.tenantId, req.user!.id, filters);
      res.json({ success: true, data: result });
    } catch (error) { next(error); }
  }

  static async getUnreadCount(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await NotificationsService.getUnreadCount(req.user!.tenantId, req.user!.id);
      res.json({ success: true, data: result });
    } catch (error) { next(error); }
  }

  static async markAsRead(req: Request, res: Response, next: NextFunction) {
    try {
      const notification = await NotificationsService.markAsRead(req.user!.tenantId, req.user!.id, req.params.id);
      res.json({ success: true, data: notification });
    } catch (error) { next(error); }
  }

  static async markAllAsRead(req: Request, res: Response, next: NextFunction) {
    try {
      await NotificationsService.markAllAsRead(req.user!.tenantId, req.user!.id);
      res.json({ success: true, data: { message: 'All notifications marked as read' } });
    } catch (error) { next(error); }
  }
}
""",
    r"notifications\notifications.routes.ts": """import { Router } from 'express';
import { NotificationsController } from './notifications.controller';
import { requireAuth } from '../../shared/middleware/auth';

const router = Router();

router.use(requireAuth); // All routes require auth

router.get('/', NotificationsController.list);
router.get('/unread-count', NotificationsController.getUnreadCount);
router.patch('/read-all', NotificationsController.markAllAsRead);
router.patch('/:id/read', NotificationsController.markAsRead);

export const notificationsRoutes = router;
"""
}

for rel_path, content in files.items():
    full_path = os.path.join(base_dir, rel_path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    with open(full_path, "w", encoding="utf-8") as f:
        f.write(content.strip() + "\\n")

print("All modules generated successfully.")
