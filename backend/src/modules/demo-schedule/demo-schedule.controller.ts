import { Request, Response, NextFunction } from 'express';
import { DemoScheduleService } from './demo-schedule.service';
import { sendCreated, sendSuccess } from '../../shared/utils/response';

const service = new DemoScheduleService();

export class DemoScheduleController {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const schedule = await service.createDemoSchedule(req.body);
      return sendCreated(res, schedule);
    } catch (error) {
      next(error);
    }
  }

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.getDemoSchedules(req.query as any);
      return sendSuccess(res, result.data, 200, result.meta);
    } catch (error) {
      next(error);
    }
  }
}
