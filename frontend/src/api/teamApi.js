import { api } from './client.js';

export const teamApi = {
  create: (body) => api.post('/teams', body),
  getMine: () => api.get('/teams/me'),
  list: (query) => api.get('/teams', query),
  get: (teamId) => api.get(`/teams/${teamId}`),
  update: (teamId, body) => api.patch(`/teams/${teamId}`, body),
  addMember: (teamId, body) => api.post(`/teams/${teamId}/members`, body),
  removeMember: (teamId, userId) => api.delete(`/teams/${teamId}/members/${userId}`),
  transferLeader: (teamId, userId) => api.post(`/teams/${teamId}/leader`, { userId }),
  lookupStudent: (teamId, studentId) => api.get(`/teams/${teamId}/students/lookup`, { studentId }),
};
