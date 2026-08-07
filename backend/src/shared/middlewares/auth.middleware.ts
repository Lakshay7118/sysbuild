import { Request, Response, NextFunction } from 'express';
import { AccessTokenPayload, verifyAccessToken } from '../utils/jwt';
import { env } from '../config/env';
import { AppError } from '../utils/errors';

// Extend Express Request to include user context
declare global {
  namespace Express {
    interface Request {
      user?: AccessTokenPayload;
      tenantId?: string;
      tenantPrisma?: any;
      enabledModules?: string[];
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

function readAccessToken(req: Request) {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice('Bearer '.length).trim();
  }

  return req.cookies?.access_token || req.cookies?.buildflow_access_token;
}

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = readAccessToken(req);

    if (isAuthDisabled()) {
      if (token) {
        req.user = verifyAccessToken(token);
        return next();
      }
      attachBypassUser(req);
      return next();
    }

    if (!token) {
      return next(AppError.unauthorized('Missing access token'));
    }

    req.user = verifyAccessToken(token);
    return next();
  } catch {
    return next(AppError.unauthorized('Invalid or expired access token'));
  }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = readAccessToken(req);

    if (isAuthDisabled()) {
      if (token) {
        req.user = verifyAccessToken(token);
        return next();
      }
      attachBypassUser(req);
      return next();
    }

    if (token) {
      req.user = verifyAccessToken(token);
    }

    return next();
  } catch {
    return next();
  }
}
