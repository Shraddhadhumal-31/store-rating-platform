import { AppError } from './errorHandler.js';

/**
 * Wraps a payload validator function that returns an array of { field, message }.
 */
export function validateBody(validatorFn) {
  return (req, res, next) => {
    const errors = validatorFn(req.body);
    if (errors.length > 0) {
      return next(new AppError(400, errors[0].message, errors));
    }
    return next();
  };
}
