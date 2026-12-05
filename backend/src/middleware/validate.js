import { z } from 'zod';
import { AppError } from '../utils/AppError.js';

const strict = (s) => (s instanceof z.ZodObject ? s.strict() : s);

function collect(issues, fields) {
  for (const issue of issues) {
    if (issue.code === 'unrecognized_keys') {
      for (const key of issue.keys) {
        const path = [...issue.path, key].join('.');
        if (!fields[path]) fields[path] = 'Unknown field.';
      }
    } else {
      const path = issue.path.join('.') || '_';
      if (!fields[path]) fields[path] = issue.message;
    }
  }
}

export function validate({ body, query, params } = {}) {
  const parts = { body, query, params };
  return (req, res, next) => {
    const fields = {};
    for (const [key, schema] of Object.entries(parts)) {
      if (!schema) continue;
      const result = strict(schema).safeParse(req[key] ?? {});
      if (result.success) req[key] = result.data;
      else collect(result.error.issues, fields);
    }
    if (Object.keys(fields).length) {
      return next(new AppError('VALIDATION_ERROR', 422, 'Validation failed.', { fields }));
    }
    return next();
  };
}