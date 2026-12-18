import { api } from './client.js';

export const submissionApi = {
  create: (teamId, milestoneId, formData) =>
    api.upload(`/teams/${teamId}/milestones/${milestoneId}/submissions`, formData),
  listForTeam: (teamId, query) => api.get(`/teams/${teamId}/submissions`, query),
  get: (id) => api.get(`/submissions/${id}`),
  getDownloadUrl: (id, fileId) => api.get(`/submissions/${id}/files/${fileId}/download`),
};
