import { app } from './app';
import { env } from './shared/config/env';
import { logger } from './shared/utils/logger';
import { prisma } from './shared/database/prisma';

const HOST = '0.0.0.0';

async function bootstrap() {
  try {
    logger.info('Connecting to database...');
    await prisma.$connect();
    logger.info('Database connected');

console.log("PORT:", env.PORT);
console.log("HOST:", HOST);

    const server = app.listen(Number(env.PORT), HOST);

console.log("SERVER =", server);
console.log("ADDRESS =", server.address());

server.on("listening", () => {
  console.log("Listening Event Fired");
  console.log("ADDRESS AFTER LISTEN =", server.address());
});

server.on("error", (err) => {
  console.error("SERVER ERROR:", err);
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
