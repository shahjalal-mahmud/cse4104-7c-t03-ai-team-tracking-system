import { api } from './client.js';

export const authApi = {
  register: (body) => api.post('/auth/register', body),
  login: (body) => api.post('/auth/login', body),
  me: () => api.get('/auth/me'),
  resetStudentPassword: (studentId, newPassword) =>
    api.post(`/students/${studentId}/reset-password`, { newPassword }),
};
