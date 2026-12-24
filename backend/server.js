import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env, validateProductionEnv } from './config/env.js';
import { seedDefaults } from './services/seedService.js';
import { createApp } from './app.js';

async function startServer() {
  validateProductionEnv();

  if (!env.mongodbUri) {
    console.error(
      '[ISKCON VOICE Backend] MONGODB_URI is not set in backend/.env. Server cannot start without MongoDB.'
    );
    process.exit(1);
  }

  await connectDatabase();
  await seedDefaults();

  const app = createApp();
  const server = app.listen(env.port, '0.0.0.0', () => {
    console.log(
      `[ISKCON VOICE Backend] Running on port ${env.port} (${env.nodeEnv})`
    );
    console.log(
      `[ISKCON VOICE Backend] Allowed CORS origins: ${env.allowedOrigins.join(', ')}`
    );
  });

  const shutdown = async (signal) => {
    console.log(`\nReceived ${signal}. Closing server...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('[ISKCON VOICE Backend] Fatal startup error:', err.message);
  process.exit(1);
});
