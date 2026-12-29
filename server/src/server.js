import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { seedDatabase } from './seed/seedData.js';

async function bootstrap() {
  const dbInfo = await connectDatabase({
    uri: env.mongodbUri,
    useMemoryDb: env.useMemoryDb,
  });

  console.log(`[db] Connected (${dbInfo.mode})`);

  if (env.seedOnBoot) {
    const result = await seedDatabase({ skipIfPopulated: true });
    if (result.seeded) {
      console.log(
        `[seed] Loaded demo data: ${result.services} services, ${result.runbooks} runbooks, ${result.incidents} incidents`
      );
      console.log(`[seed] Demo account: demo@opspulse.dev / DemoPass123!`);
    }
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`[server] OpsPulse API listening on http://localhost:${env.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[server] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('[server] Fatal startup error:', err);
  process.exit(1);
});
