import { Router } from 'express';
import { SignupController } from './signup.controller';
import { authenticate, requireSuperAdmin, validate } from '../../shared/middlewares';
import { createVisitorSignupSchema } from './signup.schema';

const publicSignupRouter = Router();
publicSignupRouter.post('/', validate(createVisitorSignupSchema), SignupController.createVisitorSignup);

const adminSignupRouter = Router();
adminSignupRouter.use(authenticate, requireSuperAdmin);
adminSignupRouter.get('/', SignupController.getVisitorSignups);

export { publicSignupRouter, adminSignupRouter };
