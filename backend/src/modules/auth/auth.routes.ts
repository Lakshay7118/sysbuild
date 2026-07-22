import { Router } from 'express';
import { AuthController } from './auth.controller';
import {
  authenticate,
  resolveTenant,
  verifyTenantMembership,
  requireRole,
  validate,
  auditLog,
} from '../../shared/middlewares';
import {
  signupSchema,
  loginSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  inviteUserSchema,
  selectTenantSchema,
} from './auth.schema';

const router = Router();

router.post('/signup', validate(signupSchema), AuthController.signup);
router.post('/login', validate(loginSchema), AuthController.login);
router.post('/refresh-token', validate(refreshTokenSchema), AuthController.refreshToken);
router.post('/logout', AuthController.logout);

// Authenticated routes
router.get('/me', authenticate, AuthController.getMe);
router.post('/select-tenant', authenticate, validate(selectTenantSchema), AuthController.selectTenant);
router.post(
  '/invite',
  authenticate,
  resolveTenant,
  verifyTenantMembership,
  requireRole('company-owner', 'company-admin'),
  validate(inviteUserSchema),
  auditLog('TenantUser'),
  AuthController.inviteUser
);

router.post('/forgot-password', validate(forgotPasswordSchema), AuthController.forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema), AuthController.resetPassword);

export const authRoutes = router;
