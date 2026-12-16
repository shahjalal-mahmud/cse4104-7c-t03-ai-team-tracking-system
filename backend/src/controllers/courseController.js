import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import * as courseService from '../services/courseService.js';

export const getCourse = asyncHandler(async (req, res) =>
  ok(res, await courseService.getCourse(req.user)));