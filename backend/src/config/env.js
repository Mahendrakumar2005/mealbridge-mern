const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const env = process.env;

module.exports = {
  PORT: env.PORT || 5000,
  MongoURI: env.MONGODB_URI || 'mongodb://localhost:27017/mealbridge',
  JWT_SECRET: env.JWT_SECRET || 'secret',
  JWT_EXPIRES_IN: env.JWT_EXPIRES_IN || '1d',
  CLIENT_URL: env.CLIENT_URL || 'http://localhost:5173',
  API_URL: env.API_URL || 'http://localhost:5000/api',
};
