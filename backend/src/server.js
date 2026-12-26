const app = require('./app');
const { connectDB } = require('./config/db');
const { PORT } = require('./config/env');

connectDB()
  .then(() => {
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    const message = err && err.message ? err.message.replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, '[REDACTED_MONGODB_URI]') : 'Unknown error';
    console.error(`Failed to start server: ${message}`);
    process.exit(1);
  });
