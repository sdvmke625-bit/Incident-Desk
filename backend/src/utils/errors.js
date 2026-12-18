export class AppError extends Error {
  constructor(message, status = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}
export const notFound = (message = 'Resource not found') => new AppError(message, 404, 'NOT_FOUND');
export const badRequest = (message, code = 'VALIDATION_ERROR') => new AppError(message, 400, code);
export const conflict = (message, code = 'CONFLICT') => new AppError(message, 409, code);
