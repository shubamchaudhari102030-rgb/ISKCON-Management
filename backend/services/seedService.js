import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { Department } from '../models/Department.js';
import { PortalSettings } from '../models/PortalSettings.js';
import { Report } from '../models/Report.js';
import { User } from '../models/User.js';
import {
  ALL_ADMIN_PERMISSIONS,
  DEFAULT_ADMIN_PERMISSIONS,
  DEFAULT_DEPARTMENTS,
  LEGACY_DEPARTMENT_MIGRATION_MAP,
} from '../utils/constants.js';

export const CURRENT_DEPARTMENTS_SEED_VERSION = 3;

export async function seedDefaults({ forceSync = false } = {}) {
  const settings = await PortalSettings.findOneAndUpdate(
    { key: 'portal_settings' },
    { $setOnInsert: { key: 'portal_settings' } },
    { upsert: true, returnDocument: 'after' }
  );

  const existingDeptCount = await Department.countDocuments();
  const needsDeptSync =
    forceSync || existingDeptCount === 0 || (settings.departmentsSeedVersion || 0) < 2;

  if (needsDeptSync) {
    // 1. Ensure all 14 official departments exist (preserving admin edits if already present)
    const officialByName = new Map();
    for (const dept of DEFAULT_DEPARTMENTS) {
      const doc = await Department.findOneAndUpdate(
        { name: dept.name },
        {
          $setOnInsert: {
            name: dept.name,
            description: dept.description,
            isActive: true,
          },
          $set: {
            displayOrder: dept.displayOrder,
          },
        },
        { upsert: true, returnDocument: 'after' }
      );
      officialByName.set(dept.name, doc);
    }

    // 2. Migrate any reports from old replaced department names and remove legacy entries
    const legacyNames = Object.keys(LEGACY_DEPARTMENT_MIGRATION_MAP);
    const legacyDocs = await Department.find({ name: { $in: legacyNames } });

    for (const oldDept of legacyDocs) {
      const targetName = LEGACY_DEPARTMENT_MIGRATION_MAP[oldDept.name];
      const targetDept = officialByName.get(targetName);
      if (targetDept) {
        await Report.updateMany(
          { department: oldDept._id },
          { $set: { department: targetDept._id } }
        );
      }
      await Department.deleteOne({ _id: oldDept._id });
    }
  }

  const needsSchemaNormalization =
    forceSync || (settings.departmentsSeedVersion || 0) < CURRENT_DEPARTMENTS_SEED_VERSION;

  if (needsSchemaNormalization) {
    // Normalize legacy report statuses, priorities, titles, and admin permissions
    await Promise.all([
      Report.updateMany({ status: 'Under Review' }, { $set: { status: 'Pending' } }),
      Report.updateMany({ status: 'Closed' }, { $set: { status: 'Resolved' } }),
      Report.updateMany({ priority: 'Normal' }, { $set: { priority: 'Medium' } }),
      Report.updateMany({ priority: 'Important' }, { $set: { priority: 'High' } }),
      Report.updateMany(
        { $or: [{ title: { $exists: false } }, { title: '' }, { title: null }] },
        { $set: { title: 'Community Report' } }
      ),
      User.updateMany(
        { role: 'admin', permissions: { $exists: false } },
        { $set: { permissions: DEFAULT_ADMIN_PERMISSIONS } }
      ),
      User.updateMany(
        { role: 'super_admin' },
        { $set: { permissions: ALL_ADMIN_PERMISSIONS } }
      ),
    ]);

    settings.departmentsSeedVersion = CURRENT_DEPARTMENTS_SEED_VERSION;
    await settings.save();
  }

  // Optional env-driven initial Super Admin bootstrap (runs once only if no super_admin exists)
  if (
    env.initialSuperAdminEmail &&
    env.initialSuperAdminPassword &&
    env.initialSuperAdminPassword.length >= 8
  ) {
    const existingSuper = await User.exists({ role: 'super_admin' });
    if (!existingSuper) {
      const passwordHash = await bcrypt.hash(env.initialSuperAdminPassword, 12);
      await User.findOneAndUpdate(
        { email: env.initialSuperAdminEmail },
        {
          $setOnInsert: {
            fullName: env.initialSuperAdminName || 'ISKCON Super Admin',
            email: env.initialSuperAdminEmail,
            passwordHash,
            authProvider: 'local',
          },
          $set: {
            role: 'super_admin',
            permissions: ALL_ADMIN_PERMISSIONS,
            isActive: true,
          },
        },
        { upsert: true }
      );
    }
  }
}
