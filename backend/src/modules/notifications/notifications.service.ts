import { prisma } from '../../shared/database/prisma';
import { AppError } from '../../shared/utils/errors';

export class NotificationsService {
  static async getUserNotifications(tenantId: string, userId: string, filters: { read?: boolean; limit?: number; offset?: number }) {
    const where: any = { tenantId, userId };
    if (filters.read !== undefined) where.read = filters.read;

    const limit = filters.limit || 20;
    const offset = filters.offset || 0;

    const [items, total] = await Promise.all([
      prisma.notification.findMany({ where, orderBy: { createdAt: 'desc' }, take: limit, skip: offset }),
      prisma.notification.count({ where }),
    ]);
    return { items, total, limit, offset };
  }

  static async markAsRead(tenantId: string, userId: string, notificationId: string) {
    const notification = await prisma.notification.findFirst({ where: { id: notificationId, tenantId, userId } });
    if (!notification) throw AppError.notFound('Notification');
    return prisma.notification.update({
      where: { id: notificationId },
      data: { read: true, readAt: new Date() },
    });
  }

  static async markAllAsRead(tenantId: string, userId: string) {
    return prisma.notification.updateMany({
      where: { tenantId, userId, read: false },
      data: { read: true, readAt: new Date() },
    });
  }

  static async getUnreadCount(tenantId: string, userId: string) {
    const count = await prisma.notification.count({ where: { tenantId, userId, read: false } });
    return { count };
  }

  static async createNotification(tenantId: string, data: any) {
    return prisma.notification.create({
      data: { ...data, tenantId, read: false },
    });
  }
}
