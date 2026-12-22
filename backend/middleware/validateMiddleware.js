import { ApiError } from '../utils/ApiError.js';
import { objectIdSchema } from '../utils/validators.js';

function formatZodIssues(error) {
  return error.issues.map((issue) => issue.message).join(' ');
}

export function validateBody(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(400, formatZodIssues(parsed.error), 'VALIDATION_ERROR');
    }
    req.validatedBody = parsed.data;
    next();
  };
}

export function validateQuery(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      throw new ApiError(400, formatZodIssues(parsed.error), 'VALIDATION_ERROR');
    }
    req.validatedQuery = parsed.data;
    next();
  };
}

export function validateObjectIdParam(paramName = 'id') {
  return (req, _res, next) => {
    const parsed = objectIdSchema.safeParse(req.params[paramName]);
    if (!parsed.success) {
      throw new ApiError(400, `Invalid ${paramName} identifier.`, 'INVALID_ID');
    }
    next();
  };
}
