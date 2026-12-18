export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const status =
    err.status ||
    (err.name === 'ValidationError' || err.name === 'ZodError'
      ? 400
      : err.name === 'CastError'
        ? 400
        : 500);
  const code =
    err.code ||
    (status === 400 ? 'VALIDATION_ERROR' : status === 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR');
  if (status >= 500) console.error(err.message);
  res.status(status).json({
    success: false,
    error: {
      code,
      message: status === 500 ? 'An unexpected server error occurred.' : err.message,
    },
  });
}
