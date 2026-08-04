import { Request, Response, NextFunction } from 'express';
import { SubscriptionService } from './subscription.service';
import { sendCreated, sendSuccess } from '../../shared/utils/response';

const service = new SubscriptionService();

export class SubscriptionController {
  async getPlans(_req: Request, res: Response, next: NextFunction) {
    try {
      const plans = await service.getPublicPlans();
      return sendSuccess(res, plans);
    } catch (error) {
      next(error);
    }
  }

  async createOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const order = await service.createSubscriptionOrder(req.body);
      return sendCreated(res, order);
    } catch (error) {
      next(error);
    }
  }

  async verifyPayment(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.verifyPaymentAndProvision(req.body);
      return sendSuccess(res, result);
    } catch (error) {
      console.error('VERIFY PAYMENT ERROR DETAILS:', error);
      next(error);
    }
  }
}
