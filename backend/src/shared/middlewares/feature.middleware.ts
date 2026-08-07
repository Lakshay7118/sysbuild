import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import { SettingsService } from '../../modules/settings/settings.service';
import { ModuleKey } from '../../modules/settings/settings.registry';

export function requireEnabledModule(moduleKey: ModuleKey) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (!req.tenantId) {
        return next(AppError.badRequest('Tenant context is required.'));
      }
      await SettingsService.assertModuleEnabled(req.tenantId, moduleKey);
      return next();
    } catch (error) {
      return next(error);
    }
  };
}
