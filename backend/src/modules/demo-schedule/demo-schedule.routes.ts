import { Router } from 'express';
import { DemoScheduleController } from './demo-schedule.controller';
import { validate } from '../../shared/middlewares/validate.middleware';
import { createDemoScheduleSchema, demoSchedulePaginationSchema } from './demo-schedule.schema';

const controller = new DemoScheduleController();

export const publicDemoRouter = Router();
publicDemoRouter.post('/', validate(createDemoScheduleSchema, 'body'), (req, res, next) =>
  controller.create(req, res, next)
);

export const adminDemoRouter = Router();
adminDemoRouter.get('/', (req, res, next) => controller.list(req, res, next));
