import { Request, Response, NextFunction } from 'express';
import { ProjectsService } from './projects.service';
import { sendSuccess, sendCreated, sendPaginated } from '../../shared/utils/response';
import {
  createProjectSchema,
  updateProjectSchema,
  createMilestoneSchema,
  updateMilestoneSchema,
  createTaskSchema,
  updateTaskSchema,
  addMemberSchema,
  createBoqItemSchema,
  updateBoqItemSchema,
  upsertProjectEstimationSchema,
  createTenderSchema,
  updateTenderSchema,
} from './projects.schema';

export class ProjectsController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await ProjectsService.list(req.tenantId!, req.query as any);
      return sendPaginated(res, result.data, result.meta.total, result.meta.page, result.meta.limit);
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const project = await ProjectsService.getById(req.tenantId!, req.params.id as string);
      return sendSuccess(res, project);
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createProjectSchema.parse(req.body);
      const project = await ProjectsService.create(req.tenantId!, data);
      return sendCreated(res, project);
    } catch (error) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateProjectSchema.parse(req.body);
      const project = await ProjectsService.update(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, project);
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      await ProjectsService.delete(req.tenantId!, req.params.id as string);
      return sendSuccess(res, { message: 'Project deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  // Milestones
  static async listMilestones(req: Request, res: Response, next: NextFunction) {
    try {
      const milestones = await ProjectsService.listMilestones(req.tenantId!, req.params.projectId as string);
      return sendSuccess(res, milestones);
    } catch (error) {
      next(error);
    }
  }

  static async createMilestone(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createMilestoneSchema.parse({ ...req.body, projectId: req.params.projectId });
      const milestone = await ProjectsService.createMilestone(req.tenantId!, data);
      return sendCreated(res, milestone);
    } catch (error) {
      next(error);
    }
  }

  static async updateMilestone(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateMilestoneSchema.parse(req.body);
      const milestone = await ProjectsService.updateMilestone(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, milestone);
    } catch (error) {
      next(error);
    }
  }

  static async completeMilestone(req: Request, res: Response, next: NextFunction) {
    try {
      const milestone = await ProjectsService.completeMilestone(req.tenantId!, req.params.id as string);
      return sendSuccess(res, milestone);
    } catch (error) {
      next(error);
    }
  }

  // Tasks
  static async listTasks(req: Request, res: Response, next: NextFunction) {
    try {
      const tasks = await ProjectsService.listTasks(req.tenantId!, req.params.projectId as string, req.query as any);
      return sendSuccess(res, tasks);
    } catch (error) {
      next(error);
    }
  }

  static async createTask(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createTaskSchema.parse({ ...req.body, projectId: req.params.projectId });
      const task = await ProjectsService.createTask(req.tenantId!, data);
      return sendCreated(res, task);
    } catch (error) {
      next(error);
    }
  }

  static async updateTask(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateTaskSchema.parse(req.body);
      const task = await ProjectsService.updateTask(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, task);
    } catch (error) {
      next(error);
    }
  }

  static async deleteTask(req: Request, res: Response, next: NextFunction) {
    try {
      await ProjectsService.deleteTask(req.tenantId!, req.params.id as string);
      return sendSuccess(res, { message: 'Task deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  // Members
  static async listMembers(req: Request, res: Response, next: NextFunction) {
    try {
      const members = await ProjectsService.listMembers(req.tenantId!, req.params.projectId as string);
      return sendSuccess(res, members);
    } catch (error) {
      next(error);
    }
  }

  static async addMember(req: Request, res: Response, next: NextFunction) {
    try {
      const data = addMemberSchema.parse({ ...req.body, projectId: req.params.projectId });
      const member = await ProjectsService.addMember(req.tenantId!, data);
      return sendCreated(res, member);
    } catch (error) {
      next(error);
    }
  }

  static async removeMember(req: Request, res: Response, next: NextFunction) {
    try {
      await ProjectsService.removeMember(req.tenantId!, req.params.projectId as string, req.params.userId as string);
      return sendSuccess(res, { message: 'Member removed successfully' });
    } catch (error) {
      next(error);
    }
  }

  // BOQ
  static async listBoq(req: Request, res: Response, next: NextFunction) {
    try {
      const boqItems = await ProjectsService.listBoq(req.tenantId!, req.params.projectId as string);
      return sendSuccess(res, boqItems);
    } catch (error) {
      next(error);
    }
  }

  static async createBoq(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createBoqItemSchema.parse({ ...req.body, projectId: req.params.projectId });
      const boqItem = await ProjectsService.createBoq(req.tenantId!, data);
      return sendCreated(res, boqItem);
    } catch (error) {
      next(error);
    }
  }

  static async updateBoq(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateBoqItemSchema.parse(req.body);
      const boqItem = await ProjectsService.updateBoq(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, boqItem);
    } catch (error) {
      next(error);
    }
  }

  static async deleteBoq(req: Request, res: Response, next: NextFunction) {
    try {
      await ProjectsService.deleteBoq(req.tenantId!, req.params.id as string);
      return sendSuccess(res, { message: 'BOQ item deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  static async approveBoq(req: Request, res: Response, next: NextFunction) {
    try {
      const boqItem = await ProjectsService.approveBoq(req.tenantId!, req.params.id as string);
      return sendSuccess(res, boqItem);
    } catch (error) {
      next(error);
    }
  }

  static async rejectBoq(req: Request, res: Response, next: NextFunction) {
    try {
      const boqItem = await ProjectsService.rejectBoq(req.tenantId!, req.params.id as string);
      return sendSuccess(res, boqItem);
    } catch (error) {
      next(error);
    }
  }

  // Estimation
  static async getEstimation(req: Request, res: Response, next: NextFunction) {
    try {
      const estimation = await ProjectsService.getEstimation(req.tenantId!, req.params.projectId as string);
      return sendSuccess(res, estimation);
    } catch (error) {
      next(error);
    }
  }

  static async upsertEstimation(req: Request, res: Response, next: NextFunction) {
    try {
      const data = upsertProjectEstimationSchema.parse({ ...req.body, projectId: req.params.projectId });
      const estimation = await ProjectsService.upsertEstimation(req.tenantId!, req.params.projectId as string, data);
      return sendSuccess(res, estimation);
    } catch (error) {
      next(error);
    }
  }

  // Tenders
  static async listTenders(req: Request, res: Response, next: NextFunction) {
    try {
      const tenders = await ProjectsService.listTenders(req.tenantId!, req.params.projectId as string);
      return sendSuccess(res, tenders);
    } catch (error) {
      next(error);
    }
  }

  static async createTender(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createTenderSchema.parse({ ...req.body, projectId: req.params.projectId });
      const tender = await ProjectsService.createTender(req.tenantId!, req.params.projectId as string, data);
      return sendCreated(res, tender);
    } catch (error) {
      next(error);
    }
  }

  static async updateTender(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateTenderSchema.parse(req.body);
      const tender = await ProjectsService.updateTender(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, tender);
    } catch (error) {
      next(error);
    }
  }

  // Dashboard Stats
  static async getDashboardStats(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await ProjectsService.getDashboardStats(req.tenantId!);
      return sendSuccess(res, stats);
    } catch (error) {
      next(error);
    }
  }
}
