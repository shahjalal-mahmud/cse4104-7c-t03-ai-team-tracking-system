import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { JWT_ALGORITHM } from '../config/constants.js';
import { AppError } from '../utils/AppError.js';
import { toUserDto } from '../utils/userDto.js';
import * as userModel from '../models/userModel.js';
import * as courseModel from '../models/courseOfferingModel.js';

const DUPLICATES = {
  users_email_lower_uq: ['EMAIL_TAKEN', 'Email is already registered.'],
  users_student_id_uq: ['STUDENT_ID_TAKEN', 'Student ID is already registered.'],
  users_github_username_lower_uq: ['GITHUB_USERNAME_TAKEN', 'GitHub username is already registered.'],
};

const dup = (code) => new AppError(code, 409, DUPLICATES_BY_CODE[code]);
const DUPLICATES_BY_CODE = Object.fromEntries(Object.values(DUPLICATES));

function signToken(user) {
  return jwt.sign({ role: user.role }, env.JWT_SECRET, {
    algorithm: JWT_ALGORITHM,
    subject: user.id,
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

export async function register(body) {
  const course = await courseModel.getActive();
  if (!course) throw new AppError('INTERNAL_ERROR', 500, 'Course offering is not configured.');

  if (course.registration_code && body.registrationCode !== course.registration_code) {
    throw new AppError('INVALID_REGISTRATION_CODE', 422, 'Registration code is wrong or missing.');
  }

  if (await userModel.findByEmail(body.email)) throw dup('EMAIL_TAKEN');
  if (await userModel.findByStudentId(body.studentId)) throw dup('STUDENT_ID_TAKEN');
  if (await userModel.findByGithubUsername(body.githubUsername)) throw dup('GITHUB_USERNAME_TAKEN');

  const passwordHash = await bcrypt.hash(body.password, env.BCRYPT_ROUNDS);
  let row;
  try {
    row = await userModel.createStudent({
      fullName: body.fullName,
      studentId: body.studentId,
      email: body.email,
      passwordHash,
      githubUsername: body.githubUsername,
    });
  } catch (err) {
    if (err.code === '23505' && DUPLICATES[err.constraint]) throw dup(DUPLICATES[err.constraint][0]);
    throw err;
  }
  const user = toUserDto(row, { id: row.id, role: row.role });
  return { token: signToken(row), user };
}

export async function login({ email, password }) {
  const invalid = () => new AppError('INVALID_CREDENTIALS', 401, 'Wrong email or password.');
  const found = await userModel.findByEmail(email);
  if (!found) throw invalid();
  if (!(await bcrypt.compare(password, found.password_hash))) throw invalid();
  const row = await userModel.touchLastLogin(found.id);
  return { token: signToken(row), user: toUserDto(row, { id: row.id, role: row.role }) };
}

export async function me(authUser) {
  const row = await userModel.findById(authUser.id);
  if (!row) throw new AppError('UNAUTHENTICATED', 401, 'Missing, invalid or expired token.');
  return toUserDto(row, authUser);
}