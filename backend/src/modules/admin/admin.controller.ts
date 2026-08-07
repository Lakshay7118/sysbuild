import { Request, Response, NextFunction } from 'express';
import { AdminService } from './admin.service';
import { SettingsService } from '../settings/settings.service';
import { sendSuccess, sendCreated, sendPaginated } from '../../shared/utils/response';
import { AppError } from '../../shared/utils/errors';
import {
  updateUserSchema,
  createRoleSchema,
  updateRoleSchema,
  updateTenantSettingsSchema,
  paginationSchema,
} from './admin.schema';

export class AdminController {
  // Users
  static async getUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = req.tenantId!;
      const filters = paginationSchema.parse(req.query);
      const result = await AdminService.getUsers(tenantId, filters);
      return sendPaginated(res, result.data, result.total, result.page, result.limit);
    } catch (error) {
      next(error);
    }
  }

  static async getUserById(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = req.tenantId!;
      const { id } = req.params;
      const user = await AdminService.getUserById(tenantId, id as string);
      return sendSuccess(res, user);
    } catch (error) {
      next(error);
    }
  }

  static async updateUser(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = req.tenantId!;
      const { id } = req.params;
      const data = updateUserSchema.parse(req.body);
      const user = await AdminService.updateUser(tenantId, id as string, data);
      return sendSuccess(res, user);
    } catch (error) {
      next(error);
    }
  }

  static async changeUserRole(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = req.tenantId!;
      const { id } = req.params;
      const { roleId } = req.body;
      if (!roleId) throw AppError.badRequest('Role ID is required');
      const user = await AdminService.changeUserRole(tenantId, id as string, roleId);
      return sendSuccess(res, user);
    } catch (error) {
      next(error);
    }
  }

  static async suspendUser(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = req.tenantId!;
      const { id } = req.params;
      const user = await AdminService.suspendUser(tenantId, id as string);
      return sendSuccess(res, user);
    } catch (error) {
      next(error);
    }
  }

  static async activateUser(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = req.tenantId!;
      const { id } = req.params;
      const user = await AdminService.activateUser(tenantId, id as string);
      return sendSuccess(res, user);
    } catch (error) {
      next(error);
    }
  }

  static async removeUser(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = req.tenantId!;
      const { id } = req.params;
      const result = await AdminService.removeUser(tenantId, id as string);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  // Roles
  static async getRoles(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = req.tenantId!;
      const roles = await AdminService.getRoles(tenantId);
      return sendSuccess(res, roles);
    } catch (error) {
      next(error);
    }
  }

  static async createRole(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = req.tenantId!;
      const data = createRoleSchema.parse(req.body);
      const role = await AdminService.createRole(tenantId, data);
      return sendCreated(res, role);
    } catch (error) {
      next(error);
    }
  }

  static async updateRole(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = req.tenantId!;
      const { id } = req.params;
      const data = updateRoleSchema.parse(req.body);
      const role = await AdminService.updateRole(tenantId, id as string, data);
      return sendSuccess(res, role);
    } catch (error) {
      next(error);
    }
  }

  static async deleteRole(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = req.tenantId!;
      const { id } = req.params;
      const result = await AdminService.deleteRole(tenantId, id as string);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  // Tenant Settings
  static async getTenantSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = req.tenantId!;
      const settings = await AdminService.getTenantSettings(tenantId);
      return sendSuccess(res, settings);
    } catch (error) {
      next(error);
    }
  }

  static async updateTenantSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = req.tenantId!;
      const data = updateTenantSettingsSchema.parse(req.body);
      const settings = await AdminService.updateTenantSettings(tenantId, data);
      return sendSuccess(res, settings);
    } catch (error) {
      next(error);
    }
  }

  // Audit Logs
  static async getAuditLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = req.tenantId!;
      const filters = paginationSchema.parse(req.query);
      const result = await AdminService.getAuditLogs(tenantId, {
        ...filters,
        action: req.query.action as string,
        entity: req.query.entity as string,
        userId: req.query.userId as string,
        startDate: req.query.startDate ? new Date(req.query.startDate as string) : undefined,
        endDate: req.query.endDate ? new Date(req.query.endDate as string) : undefined,
      });
      return sendPaginated(res, result.data, result.total, result.page, result.limit);
    } catch (error) {
      next(error);
    }
  }

  static async getAuditLogById(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = req.tenantId!;
      const { id } = req.params;
      const log = await AdminService.getAuditLogById(tenantId, id as string);
      return sendSuccess(res, log);
    } catch (error) {
      next(error);
    }
  }

  // Dashboard
  static async getDashboardStats(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = req.tenantId!;
      const stats = await AdminService.getDashboardStats(tenantId);
      return sendSuccess(res, stats);
    } catch (error) {
      next(error);
    }
  }

  // Super Admin Tenant Management
  static async getTenants(_req: Request, res: Response, next: NextFunction) {
    try {
      const tenants = await AdminService.getTenants();
      return sendSuccess(res, tenants);
    } catch (error) {
      next(error);
    }
  }

  static async toggleTenantStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { id, status } = req.body;
      const tenant = await AdminService.toggleTenantStatus(id || (req.params.id as string), status);
      return sendSuccess(res, tenant);
    } catch (error) {
      next(error);
    }
  }

  static async getCompanyProfileChangeRequests(_req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await SettingsService.listCompanyProfileChangeRequests());
    } catch (error) {
      next(error);
    }
  }

  static async approveCompanyProfileChange(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = req.params.id as string;
      return sendSuccess(res, await SettingsService.approveCompanyProfileChange(tenantId, {
        userId: req.user?.userId,
        ipAddress: req.ip || req.socket.remoteAddress || null,
        userAgent: req.headers['user-agent'] as string | undefined,
        reason: typeof req.body?.reason === 'string' ? req.body.reason : undefined,
      }));
    } catch (error) {
      next(error);
    }
  }

  static async rejectCompanyProfileChange(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = req.params.id as string;
      return sendSuccess(res, await SettingsService.rejectCompanyProfileChange(tenantId, {
        userId: req.user?.userId,
        ipAddress: req.ip || req.socket.remoteAddress || null,
        userAgent: req.headers['user-agent'] as string | undefined,
        reason: typeof req.body?.reason === 'string' ? req.body.reason : undefined,
      }));
    } catch (error) {
      next(error);
    }
  }
}
