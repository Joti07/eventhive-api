import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

type Role = 'attendee' | 'organizer';

/** Accepts both `Authorization: Bearer <token>` and `Authorization: <token>`. */
const extractToken = (header: string | undefined): string | null => {
  if (!header) return null;
  const value = header.trim();
  if (!value) return null;

  const bearer = /^Bearer\s+(\S+)$/i.exec(value);
  if (bearer) return bearer[1];

  // Raw token: must be a single chunk (no spaces)
  if (/^\S+$/.test(value) && value.toLowerCase() !== 'bearer') return value;
  return null;
};

export const authenticate = (req: Request, _res: Response, next: NextFunction): void => {
  const token = extractToken(req.headers.authorization);
  if (!token) {
    throw new AppError(401, 'Authentication required: missing or malformed token');
  }

  let decoded: string | jwt.JwtPayload;
  try {
    decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    throw new AppError(401, 'Invalid or expired token');
  }

  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    !Number.isInteger(decoded.id) ||
    (decoded.role !== 'attendee' && decoded.role !== 'organizer')
  ) {
    throw new AppError(401, 'Invalid token payload');
  }

  req.user = { id: decoded.id as number, role: decoded.role as Role };
  next();
};

export const authorize =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }
    if (!roles.includes(req.user.role)) {
      throw new AppError(403, 'You do not have permission to perform this action');
    }
    next();
  };
