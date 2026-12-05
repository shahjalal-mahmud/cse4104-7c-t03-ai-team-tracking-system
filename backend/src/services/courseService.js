import { AppError } from '../utils/AppError.js';
import { toCamel } from '../utils/caseConverter.js';
import * as courseModel from '../models/courseOfferingModel.js';

export async function getCourse(user) {
  const row = await courseModel.getActive();
  if (!row) throw new AppError('NOT_FOUND', 404, 'No active course offering.');
  const { registrationCode, ...course } = toCamel(row);
  if (user.role === 'instructor') course.registrationCode = registrationCode ?? null;
  return course;
}