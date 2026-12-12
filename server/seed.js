const bcrypt = require('bcryptjs');
const User = require('./models/User');

/**
 * Ensures the fixed primary admin account exists in MongoDB Atlas on server startup.
 * Syncs admin password/email if explicitly configured via ADMIN_PASSWORD / ADMIN_EMAIL.
 */
async function ensureAdminUser() {
  const adminUsername = (process.env.ADMIN_USERNAME || 'hp').toLowerCase().trim();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Nagamani@123';
  const adminEmail = (process.env.ADMIN_EMAIL || 'hp@jobtracker.local').toLowerCase().trim();

  const existing = await User.findOne({ username: adminUsername });
  if (!existing) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    await User.create({
      name: 'HP Admin',
      username: adminUsername,
      email: adminEmail,
      passwordHash,
      role: 'admin',
      status: 'active',
      weeklyGoal: 10,
    });
    console.log(`Seeded primary admin user "${adminUsername}" in MongoDB Atlas`);
    return;
  }

  let updated = false;
  if (existing.role !== 'admin') {
    existing.role = 'admin';
    updated = true;
  }
  if (existing.status !== 'active') {
    existing.status = 'active';
    updated = true;
  }
  if (process.env.ADMIN_EMAIL && existing.email !== adminEmail) {
    const emailTaken = await User.findOne({ email: adminEmail, _id: { $ne: existing._id } });
    if (!emailTaken) {
      existing.email = adminEmail;
      updated = true;
    }
  }
  if (process.env.ADMIN_PASSWORD) {
    const matches = await bcrypt.compare(adminPassword, existing.passwordHash);
    if (!matches) {
      existing.passwordHash = await bcrypt.hash(adminPassword, 10);
      updated = true;
    }
  }
  if (updated) {
    await existing.save();
  }
}

module.exports = { ensureAdminUser };
