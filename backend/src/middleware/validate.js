import { AppError } from '../utils/errors.js';
export const validate = (schema) => (req, res, next) => {
  const parsed = schema.safeParse({ body: req.body, query: req.query, params: req.params });
  if (!parsed.success)
    return next(
      new AppError(
        parsed.error.issues.map((i) => `${i.path.slice(1).join('.')}: ${i.message}`).join('; '),
        400,
        'VALIDATION_ERROR',
      ),
    );
  Object.assign(req, parsed.data);
  next();
};
