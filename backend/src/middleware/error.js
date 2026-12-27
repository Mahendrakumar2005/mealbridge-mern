const errorHandler = (err, req, res, next) => {
  const isInvalidDataError = err && (err.name === 'CastError' || err.name === 'ValidationError');
  const message = err && err.message ? err.message.replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, '[REDACTED_MONGODB_URI]') : 'Internal Server Error';
  console.error(message);
  const status = err.status || (isInvalidDataError ? 400 : (err.message && err.message.includes('Origin not allowed') ? 403 : 500));
  res.status(status).json({ success: false, message: isInvalidDataError ? 'Invalid request data' : message });
};

module.exports = errorHandler;
