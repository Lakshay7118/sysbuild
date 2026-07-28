import { Request, Response, NextFunction } from 'express';
import { prisma } from '../database/prisma';
import { logger } from '../utils/logger';

/**
 * Audit middleware - logs mutating operations (POST, PUT, PATCH, DELETE)
 * to the audit_logs table for compliance and traceability.
 */
export function auditLog(entity: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Only audit mutating operations
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      return next();
    }

    // Store original json method to intercept response
    const originalJson = res.json.bind(res);

    res.json = function (body: any) {
      // Log audit asynchronously after response
      if (body?.success && req.tenantId) {
        const action = mapMethodToAction(req.method);
        const entityId = req.params.id || body?.data?.id || null;

        const logAudit = async () => {
          let validUserId: string | undefined = undefined;
          if (req.user?.userId && req.user.userId !== 'usr_superadmin') {
            const existing = await prisma.user.findUnique({ where: { id: req.user.userId } });
            if (existing) validUserId = existing.id;
          }

          await prisma.auditLog.create({
            data: {
              tenantId: req.tenantId!,
              userId: validUserId,
              action,
              entity,
              entityId: entityId || undefined,
              changes: req.method === 'DELETE' ? null : sanitizeBody(req.body),
              ipAddress: req.ip || req.socket.remoteAddress || null,
              userAgent: req.headers['user-agent'] || null,
              metadata: {
                path: req.path,
                method: req.method,
                statusCode: res.statusCode,
              },
            },
          });
        };

        logAudit().catch((err) => {
          logger.error({ err }, 'Failed to write audit log');
        });
      }

      return originalJson(body);
    } as any;

    next();
  };
}

function mapMethodToAction(method: string): string {
  switch (method) {
    case 'POST': return 'CREATE';
    case 'PUT':
    case 'PATCH': return 'UPDATE';
    case 'DELETE': return 'DELETE';
    default: return method;
  }
}

function sanitizeBody(body: any): any {
  if (!body) return null;
  const sanitized = { ...body };
  // Remove sensitive fields
  delete sanitized.password;
  delete sanitized.passwordHash;
  delete sanitized.token;
  delete sanitized.refreshToken;
  return sanitized;
}
