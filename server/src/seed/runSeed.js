import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { seedDatabase } from './seedData.js';

async function main() {
  try {
    await connectDatabase({ uri: env.mongodbUri, useMemoryDb: false });
    const result = await seedDatabase({ skipIfPopulated: false });
    console.log('[seed] Complete:', result);
    console.log('[seed] Demo login: demo@opspulse.dev / DemoPass123!');
  } finally {
    await disconnectDatabase();
  }
}

main().catch((err) => {
  console.error('[seed] Failed:', err.message);
  process.exit(1);
});
