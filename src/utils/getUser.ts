import { Request } from 'express';
import { AppError } from './AppError';

/** Returns the authenticated user attached by the auth middleware. */
export const getUser = (req: Request): { id: number; role: 'attendee' | 'organizer' } => {
  if (!req.user) {
    throw new AppError(401, 'Authentication required');
  }
  return req.user;
};
