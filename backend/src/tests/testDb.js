const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

let mongod;

async function setup() {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
}

async function teardown() {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
}

async function reset() {
  const db = mongoose.connection.db;
  if (db) {
    await db.dropDatabase();
  }
}

module.exports = { setup, teardown, reset };
