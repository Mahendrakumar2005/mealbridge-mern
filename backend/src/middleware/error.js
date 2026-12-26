const errorHandler = (err, req, res, next) => {
  const message = err && err.message ? err.message.replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, '[REDACTED_MONGODB_URI]') : 'Internal Server Error';
  console.error(message);
  const status = err.status || (err.message && err.message.includes('Origin not allowed') ? 403 : 500);
  res.status(status).json({ success: false, message });
};

module.exports = errorHandler;
