import { Router } from 'express';
import { SubscriptionController } from './subscription.controller';
import { validate } from '../../shared/middlewares/validate.middleware';
import { createSubscriptionOrderSchema, verifySubscriptionPaymentSchema } from './subscription.schema';

const controller = new SubscriptionController();

export const publicSubscriptionRouter = Router();

publicSubscriptionRouter.get('/plans', (req, res, next) =>
  controller.getPlans(req, res, next)
);

publicSubscriptionRouter.post('/create-order', validate(createSubscriptionOrderSchema, 'body'), (req, res, next) =>
  controller.createOrder(req, res, next)
);

publicSubscriptionRouter.post('/verify-payment', validate(verifySubscriptionPaymentSchema, 'body'), (req, res, next) =>
  controller.verifyPayment(req, res, next)
);
