import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { ApiError } from '../utils/apiError';
import { sendError } from '../utils/apiResponse';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof ApiError) {
    return sendError(res, err.message, err.statusCode, err.details);
  }

  if (err instanceof ZodError) {
    return sendError(
      res,
      'Validation error',
      400,
      err.errors.map((e) => ({ path: e.path.join('.'), message: e.message }))
    );
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return sendError(res, 'Duplicate record already exists', 409, err.meta);
    }
    if (err.code === 'P2025') {
      return sendError(res, 'Requested record not found', 404, err.meta);
    }
  }

  console.error('[UnhandledError]', err);
  return sendError(res, 'Internal server error', 500);
}
