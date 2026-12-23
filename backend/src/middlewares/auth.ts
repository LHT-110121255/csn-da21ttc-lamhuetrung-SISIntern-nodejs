import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/apiError';

export interface AuthPayload {
  userId: string;
  email: string;
  role: Role;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(ApiError.unauthorized('Missing or invalid authorization header'));
  }

  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, env.jwtAccessSecret) as AuthPayload;
    req.user = payload;
    return next();
  } catch {
    return next(ApiError.unauthorized('Invalid or expired access token'));
  }
}

export function authorize(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(ApiError.unauthorized('Authentication required'));
    }
    if (roles.length > 0 && !roles.includes(req.user.role)) {
      return next(ApiError.forbidden('Insufficient permissions for this action'));
    }
    return next();
  };
}

export function requirePermission(code: string) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return next(ApiError.unauthorized('Authentication required'));
      }
      if (req.user.role === Role.ADMIN) {
        return next();
      }
      const match = await prisma.rolePermission.findFirst({
        where: {
          role: req.user.role,
          permission: { code },
        },
        select: { id: true },
      });
      if (!match) {
        return next(ApiError.forbidden(`Missing required permission: ${code}`));
      }
      return next();
    } catch (err) {
      return next(err);
    }
  };
}
