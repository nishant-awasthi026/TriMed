const AppError = require('../utils/AppError');

function notFound(req, res, next) {
  next(new AppError(404, 'Not found'));
}

// every error ends here, the client always gets { error: message }
// needs all 4 args, that is how express knows it is the error handler
function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.message });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Body is not valid JSON' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Too much data' });
  }
  if (err.code === 'ENOENT' || err.status === 404) {
    return res.status(404).json({ error: 'Not found' });
  }
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'Photo must be under 5 MB' });
  }
  if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.code === 'LIMIT_FILE_COUNT') {
    return res.status(400).json({ error: 'Send one photo in the "photo" field' });
  }

  // unknown error: log it, but never send the details to the client
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
}

module.exports = { notFound, errorHandler };
