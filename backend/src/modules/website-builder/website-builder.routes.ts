import { NextFunction, Request, Response, Router } from 'express';
import multer from 'multer';
import { WebsiteBuilderController } from './website-builder.controller';
import { env } from '../../shared/config/env';
import { AppError } from '../../shared/utils/errors';

const controller = new WebsiteBuilderController();
const heroVideoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.CMS_VIDEO_MAX_SIZE },
  fileFilter: (_req, file, callback) => {
    const allowedTypes = ['video/mp4', 'video/webm', 'video/quicktime'];
    if (!allowedTypes.includes(file.mimetype)) {
      callback(AppError.badRequest('Only MP4, WebM, or MOV videos can be uploaded for the landing hero.'));
      return;
    }

    callback(null, true);
  },
});

const uploadHeroVideoFile = (req: Request, res: Response, next: NextFunction) => {
  heroVideoUpload.single('file')(req, res, (error) => {
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      next(AppError.badRequest(`Hero video must be ${Math.round(env.CMS_VIDEO_MAX_SIZE / 1024 / 1024)}MB or less.`));
      return;
    }

    next(error);
  });
};

export const publicWebsiteRouter = Router();
publicWebsiteRouter.get('/home/content', (req, res, next) => controller.getPublic(req, res, next));
publicWebsiteRouter.get('/:slug', (req, res, next) => controller.getPublic(req, res, next));

export const adminWebsiteRouter = Router();
adminWebsiteRouter.post('/hero-video/upload', uploadHeroVideoFile, (req, res, next) => controller.uploadHeroVideo(req, res, next));
adminWebsiteRouter.get('/:slug/draft', (req, res, next) => controller.getDraft(req, res, next));
adminWebsiteRouter.put('/:slug/draft', (req, res, next) => controller.saveDraft(req, res, next));
adminWebsiteRouter.post('/:slug/validate', (req, res, next) => controller.validateDraft(req, res, next));
adminWebsiteRouter.post('/:slug/publish', (req, res, next) => controller.publish(req, res, next));
