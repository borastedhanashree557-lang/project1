import { ValidationError } from '../utils/errors.js';

/**
 * Runs a validator function against req[source] and attaches sanitized output.
 */
export function validate(validatorFn, source = 'body') {
  return function validateMiddleware(req, _res, next) {
    const { data, errors } = validatorFn(req[source] ?? {});
    if (errors && errors.length > 0) {
      return next(new ValidationError('Validation failed', errors));
    }
    if (source === 'query') {
      req.validatedQuery = data;
    } else {
      req[source] = data;
    }
    return next();
  };
}
