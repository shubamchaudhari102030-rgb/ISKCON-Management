import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { seedDefaults } from '../services/seedService.js';

async function run() {
  await connectDatabase();
  await seedDefaults({ forceSync: true });
  console.log('Synchronized ISKCON VOICE official 14 departments cleanly.');
  await disconnectDatabase();
}

run().catch(async (err) => {
  console.error('Department sync failed:', err.message);
  await disconnectDatabase();
  process.exit(1);
});
