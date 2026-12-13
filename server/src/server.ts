import http from 'http';
import mongoose from 'mongoose';
import { createApp } from './app';
import { connectDB } from './config/db';
import { env } from './config/env';
import { initSocket } from './sockets';
import { logger } from './utils/logger';

async function main() {
  await connectDB();
  const server = http.createServer(createApp());
  initSocket(server);
  server.listen(env.PORT, () => logger.info(`TalentAI API on :${env.PORT} (docs: /api/docs)`));

  const shutdown = async (sig: string) => {
    logger.info(`${sig} received, shutting down`);
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  logger.error('Fatal startup error', err);
  process.exit(1);
});
