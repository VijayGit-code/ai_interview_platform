import { NextFunction, Request, Response } from 'express';
import { AnyZodObject } from 'zod';

/** Validates body/query/params against a zod object: z.object({ body?, query?, params? }) */
export const validate = (schema: AnyZodObject) => (req: Request, _res: Response, next: NextFunction) => {
  const result = schema.parse({ body: req.body, query: req.query, params: req.params }) as {
    body?: unknown;
    query?: unknown;
    params?: unknown;
  };
  if (result.body !== undefined) req.body = result.body;
  next();
};
