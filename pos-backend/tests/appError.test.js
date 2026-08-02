import { describe, expect, it } from 'vitest';
import {
  AppError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  errorForStatus,
} from '../src/errors/AppError.js';

describe('AppError interface', () => {
  it.each([
    [400, BadRequestError, 'BAD_REQUEST'],
    [401, UnauthorizedError, 'UNAUTHORIZED'],
    [403, ForbiddenError, 'FORBIDDEN'],
    [404, NotFoundError, 'NOT_FOUND'],
    [409, ConflictError, 'CONFLICT'],
  ])('maps status %i to an operational error class', (status, ErrorType, code) => {
    const error = errorForStatus(status, 'Domain failure');

    expect(error).toBeInstanceOf(AppError);
    expect(error).toBeInstanceOf(ErrorType);
    expect(error).toMatchObject({
      status,
      statusCode: status,
      code,
      message: 'Domain failure',
      isOperational: true,
    });
  });

  it('keeps an explicit code for statuses without a specialised subclass', () => {
    const error = errorForStatus(503, 'Dependency unavailable', 'REDIS_UNAVAILABLE');

    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({
      status: 503,
      statusCode: 503,
      code: 'REDIS_UNAVAILABLE',
    });
  });
});
