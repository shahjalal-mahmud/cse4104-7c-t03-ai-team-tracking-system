import { z } from 'zod';
import { PAGE_DEFAULT, PAGE_SIZE_DEFAULT, PAGE_SIZE_MAX } from '../config/constants.js';

export const paginationFields = {
  page: z.coerce.number().int().min(1).default(PAGE_DEFAULT),
  pageSize: z.coerce.number().int().min(1).max(PAGE_SIZE_MAX).default(PAGE_SIZE_DEFAULT),
};

export function parsePagination(query = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || PAGE_DEFAULT);
  const pageSize = Math.min(PAGE_SIZE_MAX, Math.max(1, parseInt(query.pageSize, 10) || PAGE_SIZE_DEFAULT));
  return { page, pageSize, limit: pageSize, offset: (page - 1) * pageSize };
}

export const buildMeta = (page, pageSize, total) => ({
  page,
  pageSize,
  total,
  totalPages: Math.ceil(total / pageSize),
});