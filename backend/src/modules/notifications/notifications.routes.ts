import { Router } from 'express';
import { NotificationsController } from './notifications.controller';
import { authenticate, resolveTenant, verifyTenantMembership } from '../../shared/middlewares';

const router = Router();

router.use(authenticate, resolveTenant, verifyTenantMembership);

router.get('/', NotificationsController.list);
router.get('/unread-count', NotificationsController.getUnreadCount);
router.patch('/read-all', NotificationsController.markAllAsRead);
router.patch('/:id/read', NotificationsController.markAsRead);

export const notificationsRoutes = router;
