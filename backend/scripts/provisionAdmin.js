require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { MongoURI } = require('../src/config/env');
const User = require('../src/models/User');

const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;

if (!adminEmail || !adminPassword) {
  console.error('ADMIN_EMAIL and ADMIN_PASSWORD are required');
  process.exit(1);
}

mongoose.connect(MongoURI)
  .then(async () => {
    const existing = await User.findOne({ email: adminEmail.toLowerCase() });
    if (existing) {
      console.log('Admin already exists');
      process.exit(0);
    }
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    await User.create({
      name: 'Administrator',
      email: adminEmail.toLowerCase(),
      passwordHash,
      role: 'admin',
    });
    console.log('Admin provisioned');
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
