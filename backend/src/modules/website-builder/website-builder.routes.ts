import { Router } from 'express';
import { WebsiteBuilderController } from './website-builder.controller';

const controller = new WebsiteBuilderController();

export const publicWebsiteRouter = Router();
publicWebsiteRouter.get('/:slug', (req, res, next) => controller.getPublic(req, res, next));
publicWebsiteRouter.get('/home/content', (req, res, next) => controller.getPublic(req, res, next));

export const adminWebsiteRouter = Router();
adminWebsiteRouter.get('/:slug/draft', (req, res, next) => controller.getDraft(req, res, next));
adminWebsiteRouter.put('/:slug/draft', (req, res, next) => controller.saveDraft(req, res, next));
adminWebsiteRouter.post('/:slug/validate', (req, res, next) => controller.validateDraft(req, res, next));
adminWebsiteRouter.post('/:slug/publish', (req, res, next) => controller.publish(req, res, next));
