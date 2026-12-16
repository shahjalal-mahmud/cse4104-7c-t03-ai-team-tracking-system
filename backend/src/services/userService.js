import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import * as userModel from '../models/userModel.js';

export async function resetStudentPassword(studentId, newPassword) {
  const student = await userModel.findByStudentId(studentId);
  if (!student) throw new AppError('STUDENT_NOT_FOUND', 404, 'No student with this ID.');
  if (student.role !== 'student') {
    throw new AppError('FORBIDDEN', 403, 'Only student passwords can be reset.');
  }
  const hash = await bcrypt.hash(newPassword, env.BCRYPT_ROUNDS);
  await userModel.updatePasswordHash(student.id, hash);
}