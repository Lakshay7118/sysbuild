import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: [
      { level: 'query', emit: 'event' },
      { level: 'error', emit: 'stdout' },
      { level: 'warn', emit: 'stdout' },
    ],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

// Log slow queries in development
prisma.$on('query' as never, (e: any) => {
  if (e.duration > 500) {
    logger.warn({ duration: e.duration, query: e.query }, 'Slow query detected');
  }
});

/**
 * Creates a tenant-scoped Prisma client that automatically filters by tenantId
 * for all read/write operations on tenant-aware models.
 */
export function getTenantPrisma(tenantId: string) {
  return prisma.$extends({
    query: {
      $allModels: {
        async findMany({ model, args, query }) {
          if (hasTenantId(model)) {
            args.where = { ...args.where, tenantId };
          }
          return query(args);
        },
        async findFirst({ model, args, query }) {
          if (hasTenantId(model)) {
            args.where = { ...args.where, tenantId };
          }
          return query(args);
        },
        async findUnique({ model, args, query }) {
          return query(args);
        },
        async create({ model, args, query }) {
          if (hasTenantId(model)) {
            (args.data as any).tenantId = tenantId;
          }
          return query(args);
        },
        async createMany({ model, args, query }) {
          if (hasTenantId(model)) {
            if (Array.isArray(args.data)) {
              args.data = args.data.map((d: any) => ({ ...d, tenantId }));
            } else {
              (args.data as any).tenantId = tenantId;
            }
          }
          return query(args);
        },
        async update({ model, args, query }) {
          if (hasTenantId(model)) {
            args.where = { ...args.where, tenantId } as any;
          }
          return query(args);
        },
        async updateMany({ model, args, query }) {
          if (hasTenantId(model)) {
            args.where = { ...args.where, tenantId };
          }
          return query(args);
        },
        async delete({ model, args, query }) {
          if (hasTenantId(model)) {
            args.where = { ...args.where, tenantId } as any;
          }
          return query(args);
        },
        async deleteMany({ model, args, query }) {
          if (hasTenantId(model)) {
            args.where = { ...args.where, tenantId };
          }
          return query(args);
        },
        async count({ model, args, query }) {
          if (hasTenantId(model)) {
            args.where = { ...args.where, tenantId };
          }
          return query(args);
        },
        async aggregate({ model, args, query }) {
          if (hasTenantId(model)) {
            args.where = { ...args.where, tenantId };
          }
          return query(args);
        },
      },
    },
  });
}

// Models that do NOT have tenantId
const NON_TENANT_MODELS = new Set(['User', 'RefreshToken', 'Enquiry', 'VisitorSignup', 'DemoSchedule', 'SubscriptionPayment']);

function hasTenantId(model: string): boolean {
  return !NON_TENANT_MODELS.has(model);
}

export type TenantPrismaClient = ReturnType<typeof getTenantPrisma>;
