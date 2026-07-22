import { Router } from 'express';
import { DocumentsController } from './documents.controller';
import {
  authenticate,
  resolveTenant,
  verifyTenantMembership,
  requirePermission,
  PERMISSIONS,
} from '../../shared/middlewares';

const router = Router();

router.use(authenticate, resolveTenant, verifyTenantMembership);

router.get('/', requirePermission(PERMISSIONS.DOCUMENTS_READ), DocumentsController.list);
router.post('/', requirePermission(PERMISSIONS.DOCUMENTS_WRITE), DocumentsController.create);
router.get('/stats', requirePermission(PERMISSIONS.DOCUMENTS_READ), DocumentsController.getStats);
router.get('/:id', requirePermission(PERMISSIONS.DOCUMENTS_READ), DocumentsController.getById);
router.patch('/:id', requirePermission(PERMISSIONS.DOCUMENTS_WRITE), DocumentsController.update);
router.delete('/:id', requirePermission(PERMISSIONS.DOCUMENTS_WRITE), DocumentsController.delete);
router.post('/:id/approve', requirePermission(PERMISSIONS.DOCUMENTS_APPROVE), DocumentsController.approve);
router.post('/:id/reject', requirePermission(PERMISSIONS.DOCUMENTS_APPROVE), DocumentsController.reject);

export const documentsRoutes = router;
