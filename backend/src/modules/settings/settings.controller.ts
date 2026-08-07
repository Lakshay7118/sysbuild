import { Request, Response, NextFunction } from 'express';
import { sendSuccess } from '../../shared/utils/response';
import { AppError } from '../../shared/utils/errors';
import { SettingsService } from './settings.service';
import { SETTINGS_CATEGORIES, SettingsCategory } from './settings.registry';

function readCategory(value: unknown): SettingsCategory {
  if (typeof value !== 'string' || !SETTINGS_CATEGORIES.includes(value as SettingsCategory)) {
    throw AppError.badRequest('Unknown settings category');
  }
  return value as SettingsCategory;
}

function contextFrom(req: Request) {
  return {
    userId: req.user?.userId,
    ipAddress: req.ip || req.socket.remoteAddress || null,
    userAgent: req.headers['user-agent'] as string | undefined,
    expectedUpdatedAt: req.headers['if-unmodified-since'] as string | undefined,
    reason: typeof req.body?.reason === 'string' ? req.body.reason : undefined,
  };
}

export class SettingsController {
  static async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await SettingsService.getEffectiveSettings(req.tenantId!));
    } catch (error) {
      return next(error);
    }
  }

  static async getCategory(req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await SettingsService.getCategory(req.tenantId!, readCategory(req.params.category)));
    } catch (error) {
      return next(error);
    }
  }

  static async updateCategory(req: Request, res: Response, next: NextFunction) {
    try {
      const category = readCategory(req.params.category);
      return sendSuccess(res, await SettingsService.updateCategory(req.tenantId!, category, req.body.value, contextFrom(req)));
    } catch (error) {
      return next(error);
    }
  }

  static async resetCategory(req: Request, res: Response, next: NextFunction) {
    try {
      const category = readCategory(req.params.category);
      return sendSuccess(res, await SettingsService.resetCategory(req.tenantId!, category, contextFrom(req)));
    } catch (error) {
      return next(error);
    }
  }

  static async getAuditHistory(req: Request, res: Response, next: NextFunction) {
    try {
      const category = req.query.category ? readCategory(req.query.category) : undefined;
      return sendSuccess(res, await SettingsService.getAuditHistory(req.tenantId!, category));
    } catch (error) {
      return next(error);
    }
  }

  static async getModuleAvailability(req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await SettingsService.moduleAvailability(req.tenantId!));
    } catch (error) {
      return next(error);
    }
  }
}
