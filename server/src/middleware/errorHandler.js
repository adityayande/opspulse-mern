import mongoose from 'mongoose';
import { env } from '../config/env.js';

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details;

  // Malformed JSON body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Invalid JSON payload';
  }

  // Mongoose invalid ObjectId
  if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid identifier format for field "${err.path}"`;
  }

  // Mongoose schema validation error
  if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyPattern || err.keyValue || {});
    const fieldLabel = fields.length > 0 ? fields.join(', ') : 'value';
    message = `A record with that ${fieldLabel} already exists`;
  }

  if (statusCode >= 500 && !env.isTest) {
    console.error('[error]', err);
  }

  const payload = {
    error: {
      message: statusCode >= 500 && env.isProduction ? 'Internal server error' : message,
    },
  };

  if (details) {
    payload.error.details = details;
  }

  if (!env.isProduction && statusCode >= 500 && !env.isTest && err.stack) {
    payload.error.stack = err.stack;
  }

  res.status(statusCode).json(payload);
}
