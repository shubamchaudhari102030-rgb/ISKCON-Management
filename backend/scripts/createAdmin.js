import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { User } from '../models/User.js';
import {
  ALL_ADMIN_PERMISSIONS,
  DEFAULT_ADMIN_PERMISSIONS,
} from '../utils/constants.js';

/**
 * Trusted server-side CLI script to create or promote a Super Admin or Admin account.
 * Usage:
 *   node scripts/createAdmin.js --email superadmin@iskcon.org --password StrongPassword123 --name "Head Admin" [--role super_admin|admin]
 */
function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (key.startsWith('--') && i + 1 < argv.length) {
      args[key.slice(2)] = argv[i + 1];
      i++;
    }
  }
  return args;
}

async function run() {
  const args = parseArgs(process.argv.slice(2));
  const email = (args.email || '').trim().toLowerCase();
  const requestedRole =
    args.role === 'admin' || args.role === 'super_admin'
      ? args.role
      : 'super_admin';

  if (!email) {
    console.error(
      'Usage: node scripts/createAdmin.js --email admin@example.com [--password <pass> --name "<Full Name>" --role super_admin|admin]'
    );
    process.exit(1);
  }

  await connectDatabase();

  const permissions =
    requestedRole === 'super_admin'
      ? { ...ALL_ADMIN_PERMISSIONS }
      : { ...DEFAULT_ADMIN_PERMISSIONS };

  let user = await User.findOne({ email });
  if (user) {
    user.role = requestedRole;
    user.permissions = permissions;
    user.isActive = true;
    await user.save();
    console.log(
      `Promoted existing account "${email}" to "${requestedRole}" role cleanly.`
    );
  } else {
    const password = args.password;
    if (!password || password.length < 8) {
      console.error(
        'Account does not exist yet. Provide --password (min 8 chars) to create it.'
      );
      await disconnectDatabase();
      process.exit(1);
    }
    const passwordHash = await bcrypt.hash(password, 12);
    user = await User.create({
      fullName: (args.name || 'ISKCON VOICE Administrator').trim(),
      email,
      passwordHash,
      authProvider: 'local',
      role: requestedRole,
      permissions,
      isActive: true,
    });
    console.log(`Created new "${requestedRole}" account for "${email}".`);
  }

  await disconnectDatabase();
}

run().catch(async (err) => {
  console.error('Admin seed failed:', err.message);
  await disconnectDatabase();
  process.exit(1);
});
