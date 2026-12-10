import multer from 'multer';
import { AppError } from '../utils/AppError.js';
import { MAX_FILE_BYTES } from '../config/constants.js';

// Any file part name is accepted (part name = requirement key). Memory storage, 10 MB per file.
const parse = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_BYTES, files: 20, fields: 20 },
}).any();

// LIMIT_FILE_SIZE passes through to errorHandler (FILE_TOO_LARGE, 422).
export const upload = (req, res, next) =>
  parse(req, res, (err) => {
    if (err && err.name === 'MulterError' && err.code !== 'LIMIT_FILE_SIZE') {
      return next(new AppError('VALIDATION_ERROR', 422, `Invalid upload: ${err.message}`));
    }
    return next(err);
  });