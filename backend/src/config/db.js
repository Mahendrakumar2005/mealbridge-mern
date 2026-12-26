const mongoose = require('mongoose');
const { MongoURI } = require('./env');

const connectDB = async () => {
  try {
    await mongoose.connect(MongoURI);
    console.log('MongoDB connected');
  } catch (err) {
    const message = err && err.message ? err.message.replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, '[REDACTED_MONGODB_URI]') : 'Unknown connection error';
    console.error(`MongoDB connection failed: ${message}`);
    process.exit(1);
  }
};

module.exports = { connectDB };
