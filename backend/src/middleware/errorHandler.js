import { AppError } from '../utils/AppError.js';

function normalise(err) {
  if (err instanceof AppError) return err;
  if (err.type === 'entity.too.large' || err.status === 413) {
    return new AppError('PAYLOAD_TOO_LARGE', 413, 'Request body is too large.');
  }
  if (err.type === 'entity.parse.failed') {
    return new AppError('VALIDATION_ERROR', 422, 'Malformed JSON body.');
  }
  if (err.name === 'MulterError' && err.code === 'LIMIT_FILE_SIZE') {
    return new AppError('FILE_TOO_LARGE', 422, 'File is larger than 10 MB.');
  }
  if (err.code === '23505' && err.table === 'submissions') {
    return new AppError('SUBMISSION_EXISTS', 409, 'This team has already submitted this milestone.');
  }
  return null;
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const known = normalise(err);
  if (!known) {
    console.error(err);
    return res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'Unexpected server error.' },
    });
  }
  const error = { code: known.code, message: known.message };
  if (known.details !== undefined) error.details = known.details;
  return res.status(known.httpStatus).json({ success: false, error });
}