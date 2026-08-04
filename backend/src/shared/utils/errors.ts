export class AppError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly details?: any;

  constructor(
    code: string,
    message: string,
    statusCode = 400,
    isOperational = true,
    details?: any
  ) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
    Error.captureStackTrace(this, this.constructor);
  }

  // Common factory methods
  static badRequest(message: string, details?: any) {
    return new AppError('BAD_REQUEST', message, 400, true, details);
  }

  static unauthorized(message = 'Authentication required') {
    return new AppError('UNAUTHORIZED', message, 401);
  }

  static forbidden(message = 'You do not have permission to access this resource') {
    return new AppError('FORBIDDEN', message, 403);
  }

  static notFound(resource = 'Resource') {
    return new AppError('NOT_FOUND', `${resource} not found`, 404);
  }

  static conflict(message: string) {
    return new AppError('CONFLICT', message, 409);
  }

  static tooMany(message = 'Too many requests, please try again later') {
    return new AppError('TOO_MANY_REQUESTS', message, 429);
  }

  static internal(message = 'An unexpected error occurred') {
    return new AppError('INTERNAL_ERROR', message, 500, false);
  }

  static validationError(message: string, details?: any) {
    return new AppError('VALIDATION_ERROR', message, 422, true, details);
  }
}
