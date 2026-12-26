const mongoose = require('mongoose');
const { MongoURI } = require('./env');

const connectDB = async () => {
  try {
    await mongoose.connect(MongoURI);
    console.log('MongoDB connected');
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

module.exports = { connectDB };
