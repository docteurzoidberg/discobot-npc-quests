// Typed domain errors carrying an HTTP status code. The central errorHandler
// (src/middlewares/common.ts) maps `statusCode` to the response status, so any
// route that lets one of these bubble up returns the right status automatically.

export class ValidationError extends Error {
  readonly statusCode = 400;
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends Error {
  readonly statusCode = 404;
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}
