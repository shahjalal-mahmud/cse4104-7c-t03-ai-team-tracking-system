import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import * as authService from '../services/authService.js';

export const register = asyncHandler(async (req, res) =>
  ok(res, await authService.register(req.body), undefined, 201));

export const login = asyncHandler(async (req, res) =>
  ok(res, await authService.login(req.body)));

export const me = asyncHandler(async (req, res) =>
  ok(res, await authService.me(req.user)));