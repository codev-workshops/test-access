// Typed application error used across the server for normalized responses.

export class AppError extends Error {
  statusCode: number;
  code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export const badRequest = (message: string, code = 'BAD_REQUEST') =>
  new AppError(400, code, message);
export const unauthorized = (message = 'Unauthorized', code = 'UNAUTHORIZED') =>
  new AppError(401, code, message);
export const upstreamUnavailable = (message: string, code = 'UPSTREAM_UNAVAILABLE') =>
  new AppError(502, code, message);
export const upstreamTimeout = (message: string, code = 'UPSTREAM_TIMEOUT') =>
  new AppError(504, code, message);
