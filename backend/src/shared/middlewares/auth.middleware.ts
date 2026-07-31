import { Request, Response, NextFunction } from 'express';
import { AccessTokenPayload } from '../utils/jwt';

// Extend Express Request to include user context
declare global {
  namespace Express {
    interface Request {
      user?: AccessTokenPayload;
      tenantId?: string;
      tenantPrisma?: any;
    }
  }
}

export function isAuthDisabled() {
  return true;
}

function attachBypassUser(req: Request) {
  req.user = {
    userId: (req.headers['x-user-id'] as string | undefined) || 'dev-bypass-user',
    email: 'dev-bypass@buildflow.local',
    tenantId: req.headers['x-tenant-id'] as string | undefined,
    role: 'super-admin',
    permissions: ['*'],
    isSuperAdmin: true,
  };
}

/**
 * Testing middleware - attaches an open demo user without verifying tokens.
 */
export function authenticate(req: Request, _res: Response, next: NextFunction) {
  attachBypassUser(req);
  next();
}

/**
 * Optional testing middleware - attaches the same open demo user.
 */
export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  attachBypassUser(req);
  next();
}
