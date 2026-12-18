import { api } from './client.js';

export const gradeApi = {
  get: (submissionId) => api.get(`/submissions/${submissionId}/grade`),
  save: (submissionId, body) => api.put(`/submissions/${submissionId}/grade`, body),
  approve: (submissionId) => api.post(`/submissions/${submissionId}/grade/approve`),
  publish: (submissionId) => api.post(`/submissions/${submissionId}/grade/publish`),
  unpublish: (submissionId) => api.post(`/submissions/${submissionId}/grade/unpublish`),
};
