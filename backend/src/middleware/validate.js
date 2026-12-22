const AppError = require('../utils/AppError');

// checks req.body with a zod schema, replies 400 with the first problem
function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body || {});

    if (!result.success) {
      const issue = result.error.issues[0];
      const field = issue.path.join('.');
      const message = field ? `${field}: ${issue.message}` : issue.message;
      return next(new AppError(400, message));
    }

    req.body = result.data; // cleaned values (trimmed, defaults filled)
    next();
  };
}

module.exports = validate;
