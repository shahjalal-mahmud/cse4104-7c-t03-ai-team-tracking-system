import { toCamel } from './caseConverter.js';

// row: users table row; viewer: req.user or null. Email only for self or instructor.
export function toUserDto(row, viewer) {
  const u = toCamel(row);
  const dto = {
    id: u.id,
    fullName: u.fullName,
    role: u.role,
    studentId: u.studentId ?? null,
    githubUsername: u.githubUsername ?? null,
    lastLoginAt: u.lastLoginAt ?? null,
    createdAt: u.createdAt,
  };
  if (viewer && (viewer.id === u.id || viewer.role === 'instructor')) dto.email = u.email;
  return dto;
}