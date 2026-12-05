import { z } from 'zod';
import {
  PASSWORD_MIN, PASSWORD_MAX, STUDENT_ID_LENGTH, EMAIL_MAX,
  FULL_NAME_MIN, FULL_NAME_MAX, GITHUB_USERNAME_MAX,
} from '../config/constants.js';

export const passwordRule = z
  .string()
  .min(PASSWORD_MIN, `Password must be at least ${PASSWORD_MIN} characters.`)
  .max(PASSWORD_MAX, `Password must be at most ${PASSWORD_MAX} characters.`)
  .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
  .regex(/[0-9]/, 'Password must contain at least one digit.');

export const registerBody = z.object({
  fullName: z.string().trim().min(FULL_NAME_MIN, 'Full name is too short.').max(FULL_NAME_MAX, 'Full name is too long.'),
  studentId: z.string().regex(new RegExp(`^[0-9]{${STUDENT_ID_LENGTH}}$`), `Student ID must be exactly ${STUDENT_ID_LENGTH} digits.`),
  email: z.string().trim().email('Email is not valid.').max(EMAIL_MAX, 'Email is too long.'),
  githubUsername: z
    .string()
    .min(1, 'GitHub username is required.')
    .max(GITHUB_USERNAME_MAX, 'GitHub username is too long.')
    .regex(/^[A-Za-z0-9][A-Za-z0-9-]*$/, 'GitHub username may contain letters, digits and hyphens, and cannot start with a hyphen.'),
  password: passwordRule,
  registrationCode: z.string().optional(),
});

export const loginBody = z.object({
  email: z.string().trim().min(1, 'Email is required.'),
  password: z.string().min(1, 'Password is required.'),
});

export const resetPasswordParams = z.object({
  studentId: z.string().regex(new RegExp(`^[0-9]{${STUDENT_ID_LENGTH}}$`), `Student ID must be exactly ${STUDENT_ID_LENGTH} digits.`),
});

export const resetPasswordBody = z.object({
  newPassword: passwordRule,
});