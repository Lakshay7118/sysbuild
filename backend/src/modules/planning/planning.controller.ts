import { Request, Response, NextFunction } from 'express';
import { PlanningService } from './planning.service';
import { sendSuccess, sendCreated } from '../../shared/utils/response';
import { createScheduleTaskSchema, updateScheduleTaskSchema } from './planning.schema';

export class PlanningController {
  static async listTasks(req: Request, res: Response, next: NextFunction) {
    try {
      const { projectId, status, startDate, endDate } = req.query as any;
      const tasks = await PlanningService.listTasks(
        req.tenantId!,
        projectId,
        status,
        startDate ? new Date(startDate) : undefined,
        endDate ? new Date(endDate) : undefined
      );
      return sendSuccess(res, tasks);
    } catch (error) {
      next(error);
    }
  }

  static async createTask(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createScheduleTaskSchema.parse(req.body);
      const task = await PlanningService.createTask(req.tenantId!, data);
      return sendCreated(res, task);
    } catch (error) {
      next(error);
    }
  }

  static async getTask(req: Request, res: Response, next: NextFunction) {
    try {
      const task = await PlanningService.getTask(req.tenantId!, req.params.id as string);
      return sendSuccess(res, task);
    } catch (error) {
      next(error);
    }
  }

  static async updateTask(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateScheduleTaskSchema.parse(req.body);
      const task = await PlanningService.updateTask(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, task);
    } catch (error) {
      next(error);
    }
  }

  static async deleteTask(req: Request, res: Response, next: NextFunction) {
    try {
      await PlanningService.deleteTask(req.tenantId!, req.params.id as string);
      return sendSuccess(res, { message: 'Task deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  static async getGanttData(req: Request, res: Response, next: NextFunction) {
    try {
      const tasks = await PlanningService.getGanttData(req.tenantId!, req.params.projectId as string);
      return sendSuccess(res, tasks);
    } catch (error) {
      next(error);
    }
  }
}
