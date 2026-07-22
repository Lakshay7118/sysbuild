import { Request, Response, NextFunction } from 'express';
import { NotificationsService } from './notifications.service';
import { sendSuccess } from '../../shared/utils/response';

export class NotificationsController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { read, limit, offset } = req.query as any;
      const result = await NotificationsService.getUserNotifications(req.tenantId!, req.user!.userId, {
        read: read !== undefined ? read === 'true' : undefined,
        limit: limit ? parseInt(limit, 10) : undefined,
        offset: offset ? parseInt(offset, 10) : undefined,
      });
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async getUnreadCount(req: Request, res: Response, next: NextFunction) {
    try {
      const count = await NotificationsService.getUnreadCount(req.tenantId!, req.user!.userId);
      return sendSuccess(res, count);
    } catch (error) {
      next(error);
    }
  }

  static async markAsRead(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await NotificationsService.markAsRead(req.tenantId!, req.user!.userId, req.params.id as string);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async markAllAsRead(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await NotificationsService.markAllAsRead(req.tenantId!, req.user!.userId);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }
}
