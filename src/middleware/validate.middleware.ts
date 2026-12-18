import { NextFunction, Request, Response } from 'express';
import { ZodError, ZodTypeAny } from 'zod';
import { AppError, FieldError } from '../utils/AppError';

interface Schemas {
  body?: ZodTypeAny;
  params?: ZodTypeAny;
  query?: ZodTypeAny;
}

const formatIssues = (error: ZodError, fallbackField: string): FieldError[] =>
  error.issues.map((issue) => ({
    field: issue.path.length ? issue.path.join('.') : fallbackField,
    message: issue.message,
  }));

/**
 * Validates body / params / query with Zod.
 * - parsed body replaces req.body
 * - parsed query is exposed as res.locals.query (req.query is read-only in Express 5)
 */
export const validate =
  (schemas: Schemas) =>
  (req: Request, res: Response, next: NextFunction): void => {
    const errors: FieldError[] = [];

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) errors.push(...formatIssues(result.error, 'params'));
    }

    if (schemas.body) {
      // Express 5 leaves req.body undefined when no body was sent
      const result = schemas.body.safeParse(req.body ?? {});
      if (result.success) req.body = result.data;
      else errors.push(...formatIssues(result.error, 'body'));
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (result.success) res.locals.query = result.data;
      else errors.push(...formatIssues(result.error, 'query'));
    }

    if (errors.length > 0) {
      throw new AppError(400, 'Validation Error', errors);
    }
    next();
  };
