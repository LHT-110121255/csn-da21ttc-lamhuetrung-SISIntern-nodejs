import app from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';

async function bootstrap() {
  const server = app.listen(env.port, () => {
    console.log(`[SISIntern API] Server running on http://localhost:${env.port}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`[SISIntern API] Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('[SISIntern API] Failed to start server:', err);
  process.exit(1);
});
