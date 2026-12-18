import { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../utils/AppError';

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
};

interface PgLikeError {
  code?: string;
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
    return;
  }

  // Malformed JSON / oversized payload from express.json()
  if (err && typeof err === 'object' && 'type' in err) {
    const type = (err as { type?: string }).type;
    if (type === 'entity.parse.failed') {
      res.status(400).json({ success: false, message: 'Invalid JSON in request body' });
      return;
    }
    if (type === 'entity.too.large') {
      res.status(413).json({ success: false, message: 'Request body too large' });
      return;
    }
  }

  // PostgreSQL errors that map to client errors (never leak raw SQL errors)
  const code = (err as PgLikeError | undefined)?.code;
  if (code === '23505') {
    res.status(409).json({ success: false, message: 'Resource already exists' });
    return;
  }
  if (code && ['23502', '23503', '23514', '22P02', '22003', '22007', '22008'].includes(code)) {
    res.status(400).json({ success: false, message: 'Invalid input data' });
    return;
  }

  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Internal Server Error' });
};
