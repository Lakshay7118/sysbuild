import { app } from './app';
import { env } from './shared/config/env';
import { logger } from './shared/utils/logger';
import { prisma } from './shared/database/prisma';

async function bootstrap() {
  try {
    await prisma.$connect();
    logger.info('Database connected');

    const server = app.listen(env.PORT, () => {
      logger.info(`BuildFlow ERP API running on http://localhost:${env.PORT}`);
      logger.info(`Health check: http://localhost:${env.PORT}/api/v1/health`);
      logger.info(`Environment: ${env.NODE_ENV}`);
      logger.info('Application ready');
    });

    const shutdown = async (signal: string) => {
      logger.info(`${signal} received. Shutting down gracefully...`);

      server.close(async () => {
        logger.info('HTTP server closed');
        await prisma.$disconnect();
        logger.info('Database connection closed');
        process.exit(0);
      });

      setTimeout(() => {
        logger.error('Could not close connections in time, forcefully shutting down');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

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
