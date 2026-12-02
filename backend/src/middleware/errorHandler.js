export class AppError extends Error {
  constructor(statusCode, message, errors = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    const payload = { message: err.message };
    if (err.errors) {
      payload.errors = err.errors;
    }
    return res.status(err.statusCode).json(payload);
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON request body.' });
  }

  if (err?.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      message: 'A record with that email already exists.',
    });
  }

  if (err?.name === 'JsonWebTokenError' || err?.name === 'TokenExpiredError') {
    return res.status(401).json({ message: 'Invalid or expired authentication token.' });
  }

  console.error('Unhandled error:', err);
  return res.status(500).json({
    message: 'An unexpected internal server error occurred.',
  });
}
