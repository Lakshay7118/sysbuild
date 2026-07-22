import { app } from './app';
import { env } from './shared/config/env';
import { logger } from './shared/utils/logger';
import { prisma } from './shared/database/prisma';
import * as argon2 from 'argon2';

async function ensureSuperAdmin() {
  try {
    const existing = await prisma.user.findUnique({
      where: { email: 'admin@buildflow.io' },
    });

    if (!existing) {
      const passwordHash = await argon2.hash('SuperAdmin@123', { type: argon2.argon2id });
      await prisma.user.create({
        data: {
          email: 'admin@buildflow.io',
          passwordHash,
          firstName: 'Super',
          lastName: 'Admin',
          isEmailVerified: true,
          emailVerified: true,
          isSuperAdmin: true,
          status: 'active',
        },
      });
      logger.info('🔑 Super Admin auto-provisioned: admin@buildflow.io');
    } else {
      logger.info('🔑 Super Admin ensured');
    }
  } catch (error) {
    logger.warn({ err: error }, 'Could not verify Super Admin on startup');
  }
}

async function bootstrap() {
  try {
    // Verify database connection
    await prisma.$connect();
    logger.info('✅ Database connected');

    // Ensure Super Admin exists
    await ensureSuperAdmin();

    // Start HTTP server
    const server = app.listen(env.PORT, () => {
      logger.info(`🚀 BuildFlow ERP API running on http://localhost:${env.PORT}`);
      logger.info(`📋 Health check: http://localhost:${env.PORT}/api/v1/health`);
      logger.info(`🌍 Environment: ${env.NODE_ENV}`);
      logger.info('✅ Application Ready');
    });

    // Graceful shutdown
    const shutdown = async (signal: string) => {
      logger.info(`${signal} received. Shutting down gracefully...`);

      server.close(async () => {
        logger.info('HTTP server closed');
        await prisma.$disconnect();
        logger.info('Database connection closed');
        process.exit(0);
      });

      // Force shutdown after 10s
      setTimeout(() => {
        logger.error('Could not close connections in time, forcefully shutting down');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    // Unhandled errors
    process.on('unhandledRejection', (reason) => {
      logger.error({ reason }, 'Unhandled rejection');
    });

    process.on('uncaughtException', (error) => {
      logger.fatal({ err: error }, 'Uncaught exception');
      process.exit(1);
    });
  } catch (error) {
    logger.fatal({ err: error }, 'Failed to start server');
    await prisma.$disconnect();
    process.exit(1);
  }
}

bootstrap();
