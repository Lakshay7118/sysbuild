import { Request, Response, NextFunction } from 'express';
import { SignupService } from './signup.service';
import { createVisitorSignupSchema, signupPaginationSchema } from './signup.schema';
import { sendCreated, sendPaginated } from '../../shared/utils';

export class SignupController {
  static async createVisitorSignup(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createVisitorSignupSchema.parse(req.body);
      const meta = {
        ipAddress: req.ip || req.socket.remoteAddress,
        userAgent: req.headers['user-agent'],
      };
      const result = await SignupService.createVisitorSignup(data, meta);
      return sendCreated(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async getVisitorSignups(req: Request, res: Response, next: NextFunction) {
    try {
      const filters = signupPaginationSchema.parse(req.query);
      const result = await SignupService.getVisitorSignups(filters);
      return sendPaginated(res, result.data, result.total, result.page, result.limit);
    } catch (error) {
      next(error);
    }
  }
}
