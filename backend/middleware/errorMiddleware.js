import multer from 'multer';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export function notFoundHandler(_req, res) {
  res.status(404).json({
    error: 'API endpoint not found.',
    code: 'NOT_FOUND',
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        error: 'Each attachment must be 5 MB or smaller.',
        code: 'FILE_TOO_LARGE',
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        error: 'Maximum of 3 attachments allowed per report.',
        code: 'TOO_MANY_FILES',
      });
    }
    return res.status(400).json({
      error: err.message || 'File upload failed.',
      code: 'UPLOAD_ERROR',
    });
  }

  if (err?.name === 'ValidationError') {
    const messages = Object.values(err.errors || {})
      .map((e) => e.message)
      .join(' ');
    return res.status(400).json({
      error: messages || 'Validation failed.',
      code: 'MONGOOSE_VALIDATION_ERROR',
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({
      error: 'Invalid identifier format.',
      code: 'INVALID_ID',
    });
  }

  if (err?.code === 11000) {
    return res.status(409).json({
      error: 'A record with this unique value already exists.',
      code: 'DUPLICATE_KEY',
    });
  }

  const dbUnavailableNames = new Set([
    'MongoServerSelectionError',
    'MongooseServerSelectionError',
    'MongoNetworkError',
    'MongoNetworkTimeoutError',
    'MongoNotConnectedError',
  ]);
  if (dbUnavailableNames.has(err?.name)) {
    if (!env.isTest) {
      console.error('Database availability error:', err?.name);
    }
    return res.status(503).json({
      error: 'Database service is temporarily unavailable. Please try again shortly.',
      code: 'DATABASE_UNAVAILABLE',
    });
  }

  if (!env.isTest) {
    console.error('Unhandled backend error:', err?.message || err);
  }

  return res.status(500).json({
    error: 'Internal server error. Please try again shortly.',
    code: 'INTERNAL_SERVER_ERROR',
  });
}
