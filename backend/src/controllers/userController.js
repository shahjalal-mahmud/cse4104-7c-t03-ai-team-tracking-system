import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import * as userService from '../services/userService.js';

export const resetStudentPassword = asyncHandler(async (req, res) => {
  await userService.resetStudentPassword(req.params.studentId, req.body.newPassword);
  return ok(res, null);
});