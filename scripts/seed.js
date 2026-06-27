/**
 * Database Seeder
 *
 * Idempotent — safe to run on every container start.
 * Creates the three system roles and the default ADMIN user if they
 * do not already exist.
 *
 * Usage:
 *   node scripts/seed.js
 *   (or via entrypoint.sh on container startup)
 */

require('dotenv').config();

const bcrypt          = require('bcrypt');
const { sequelize, User, Role } = require('../src/models');

const ROLES = ['ADMIN', 'GRANTOR', 'GRANTEE'];

const seed = async () => {
  try {
    await sequelize.authenticate();
    console.log('[seed] Database connected.');

    // Sync schema — alter:true adds missing columns/tables without dropping data
    await sequelize.sync({ alter: true });
    console.log('[seed] Schema up to date.');

    /* ── Roles ─────────────────────────────────────────────────────────── */
    const roleMap = {};
    for (const name of ROLES) {
      const [role, created] = await Role.findOrCreate({ where: { name } });
      roleMap[name] = role;
      console.log(`[seed] Role '${name}' ${created ? 'created' : 'already exists'}.`);
    }

    /* ── Default Admin User ─────────────────────────────────────────────── */
    const adminEmail    = process.env.ADMIN_EMAIL    || 'admin@grantportal.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123!';
    const adminName     = process.env.ADMIN_NAME     || 'Admin User';

    let admin = await User.findOne({ where: { email: adminEmail } });

    if (!admin) {
      const password_hash = await bcrypt.hash(adminPassword, 10);
      admin = await User.create({ name: adminName, email: adminEmail, password_hash });
      console.log(`[seed] Admin user '${adminEmail}' created.`);
    } else {
      console.log(`[seed] Admin user '${adminEmail}' already exists.`);
    }

    // Assign ADMIN role (idempotent)
    const currentRoles = await admin.getRoles();
    if (!currentRoles.some((r) => r.name === 'ADMIN')) {
      await admin.addRole(roleMap['ADMIN']);
      console.log('[seed] ADMIN role assigned to admin user.');
    }

    console.log('[seed] ✔ Seeding complete.');
    process.exit(0);
  } catch (err) {
    console.error('[seed] ✘ Error:', err.message);
    process.exit(1);
  }
};

seed();
