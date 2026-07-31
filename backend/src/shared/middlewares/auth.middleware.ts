import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, AccessTokenPayload } from '../utils/jwt';
import { AppError } from '../utils/errors';
import { env } from '../config/env';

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
  return env.DISABLE_AUTH && env.NODE_ENV !== 'production';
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
 * Authentication middleware - verifies JWT and attaches user to request.
 */
export function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    if (isAuthDisabled()) {
      attachBypassUser(req);
      return next();
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(AppError.unauthorized());
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return next(AppError.unauthorized());
    }

    req.user = verifyAccessToken(token);
    next();
  } catch {
    next(AppError.unauthorized('Invalid or expired access token'));
  }
}

/**
 * Optional authentication - does not throw if no token is present.
 */
export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    if (isAuthDisabled()) {
      attachBypassUser(req);
      return next();
    }

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      if (token) {
        req.user = verifyAccessToken(token);
      }
    }
  } catch {
    // Silently ignore
  }
  next();
}
