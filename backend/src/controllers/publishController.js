const publishService = require('../services/publishService');
const AppError = require('../utils/AppError');

// the "Tap to retry" button
async function publishPending(req, res) {
  const result = await publishService.publishPending(req.user.storeId);
  const tried = Object.keys(result);

  if (tried.length === 0) {
    return res.json({ message: 'Nothing to publish' });
  }

  const allDone = tried.every((kind) => result[kind] === true);
  if (!allDone) {
    throw new AppError(503, 'The website server is not answering. Try again in a few minutes. Your data is saved.');
  }

  res.json({ message: 'published', ...result });
}

module.exports = { publishPending };
