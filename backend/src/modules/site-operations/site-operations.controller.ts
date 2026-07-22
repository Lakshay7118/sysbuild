import { Request, Response, NextFunction } from 'express';
import { SiteOperationsService } from './site-operations.service';
import { sendSuccess, sendCreated } from '../../shared/utils/response';
import {
  createSiteLogSchema,
  updateSiteLogSchema,
  createIssueTicketSchema,
  updateIssueTicketSchema,
  createInspectionSchema,
  updateInspectionSchema,
} from './site-operations.schema';

export class SiteOperationsController {
  // Site Logs
  static async listLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const { projectId, startDate, endDate } = req.query as any;
      const logs = await SiteOperationsService.listSiteLogs(
        req.tenantId!,
        projectId,
        startDate ? new Date(startDate) : undefined,
        endDate ? new Date(endDate) : undefined
      );
      return sendSuccess(res, logs);
    } catch (error) {
      next(error);
    }
  }

  static async createLog(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createSiteLogSchema.parse(req.body);
      const log = await SiteOperationsService.createSiteLog(req.tenantId!, data);
      return sendCreated(res, log);
    } catch (error) {
      next(error);
    }
  }

  static async getLog(req: Request, res: Response, next: NextFunction) {
    try {
      const log = await SiteOperationsService.getSiteLog(req.tenantId!, req.params.id as string);
      return sendSuccess(res, log);
    } catch (error) {
      next(error);
    }
  }

  static async updateLog(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateSiteLogSchema.parse(req.body);
      const log = await SiteOperationsService.updateSiteLog(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, log);
    } catch (error) {
      next(error);
    }
  }

  // Issue Tickets
  static async listIssues(req: Request, res: Response, next: NextFunction) {
    try {
      const { projectId, status, severity } = req.query as any;
      const issues = await SiteOperationsService.listIssueTickets(req.tenantId!, projectId, status, severity);
      return sendSuccess(res, issues);
    } catch (error) {
      next(error);
    }
  }

  static async createIssue(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createIssueTicketSchema.parse(req.body);
      const issue = await SiteOperationsService.createIssueTicket(req.tenantId!, req.user!.userId, data);
      return sendCreated(res, issue);
    } catch (error) {
      next(error);
    }
  }

  static async getIssue(req: Request, res: Response, next: NextFunction) {
    try {
      const issue = await SiteOperationsService.getIssueTicket(req.tenantId!, req.params.id as string);
      return sendSuccess(res, issue);
    } catch (error) {
      next(error);
    }
  }

  static async updateIssue(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateIssueTicketSchema.parse(req.body);
      const issue = await SiteOperationsService.updateIssueTicket(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, issue);
    } catch (error) {
      next(error);
    }
  }

  static async resolveIssue(req: Request, res: Response, next: NextFunction) {
    try {
      const { resolution } = req.body;
      const issue = await SiteOperationsService.resolveIssueTicket(req.tenantId!, req.params.id as string, resolution);
      return sendSuccess(res, issue);
    } catch (error) {
      next(error);
    }
  }

  // Inspections
  static async listInspections(req: Request, res: Response, next: NextFunction) {
    try {
      const { projectId, status } = req.query as any;
      const inspections = await SiteOperationsService.listInspections(req.tenantId!, projectId, status);
      return sendSuccess(res, inspections);
    } catch (error) {
      next(error);
    }
  }

  static async createInspection(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createInspectionSchema.parse(req.body);
      const inspection = await SiteOperationsService.createInspection(req.tenantId!, req.user!.userId, data);
      return sendCreated(res, inspection);
    } catch (error) {
      next(error);
    }
  }

  static async getInspection(req: Request, res: Response, next: NextFunction) {
    try {
      const inspection = await SiteOperationsService.getInspection(req.tenantId!, req.params.id as string);
      return sendSuccess(res, inspection);
    } catch (error) {
      next(error);
    }
  }

  static async updateInspection(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateInspectionSchema.parse(req.body);
      const inspection = await SiteOperationsService.updateInspection(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, inspection);
    } catch (error) {
      next(error);
    }
  }

  static async completeInspection(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateInspectionSchema.parse(req.body);
      const inspection = await SiteOperationsService.completeInspection(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, inspection);
    } catch (error) {
      next(error);
    }
  }

  static async getDashboard(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await SiteOperationsService.getDashboardStats(req.tenantId!);
      return sendSuccess(res, stats);
    } catch (error) {
      next(error);
    }
  }
}
