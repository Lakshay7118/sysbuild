import { NextFunction, Request, Response, Router } from 'express';
import multer from 'multer';
import { DocumentsController } from './documents.controller';
import { env } from '../../shared/config/env';
import { AppError } from '../../shared/utils/errors';
import {
  authenticate,
  resolveTenant,
  verifyTenantMembership,
  requirePermission,
  requireEnabledModule,
  PERMISSIONS,
} from '../../shared/middlewares';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_FILE_SIZE },
  fileFilter: (_req, file, callback) => {
    const isDocument =
      file.mimetype.startsWith('image/') ||
      file.mimetype.startsWith('text/') ||
      file.mimetype.startsWith('application/');

    if (!isDocument || file.mimetype.startsWith('audio/') || file.mimetype.startsWith('video/')) {
      callback(AppError.badRequest('Only photos, PDFs, and document files can be uploaded.'));
      return;
    }

    callback(null, true);
  },
});

const uploadDocumentFile = (req: Request, res: Response, next: NextFunction) => {
  upload.single('file')(req, res, (error) => {
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      next(AppError.badRequest(`File size must be ${Math.round(env.MAX_FILE_SIZE / 1024 / 1024)}MB or less.`));
      return;
    }

    next(error);
  });
};

router.use(authenticate, resolveTenant, verifyTenantMembership);
router.use(requireEnabledModule('documents'));

router.get('/', requirePermission(PERMISSIONS.DOCUMENTS_READ), DocumentsController.list);
router.post('/', requirePermission(PERMISSIONS.DOCUMENTS_CREATE, PERMISSIONS.DOCUMENTS_WRITE), uploadDocumentFile, DocumentsController.create);
router.get('/stats', requirePermission(PERMISSIONS.DOCUMENTS_READ), DocumentsController.getStats);
router.get('/:id', requirePermission(PERMISSIONS.DOCUMENTS_READ), DocumentsController.getById);
router.patch('/:id', requirePermission(PERMISSIONS.DOCUMENTS_WRITE), DocumentsController.update);
router.delete('/:id', requirePermission(PERMISSIONS.DOCUMENTS_WRITE), DocumentsController.delete);
router.post('/:id/approve', requirePermission(PERMISSIONS.DOCUMENTS_APPROVE), DocumentsController.approve);
router.post('/:id/reject', requirePermission(PERMISSIONS.DOCUMENTS_APPROVE), DocumentsController.reject);

export const documentsRoutes = router;
