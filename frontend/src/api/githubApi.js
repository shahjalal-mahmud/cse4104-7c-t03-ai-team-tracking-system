import { api } from './client.js';

export const githubApi = {
  sync: (teamId) => api.post(`/teams/${teamId}/github/sync`),
  getLatestRun: (teamId) => api.get(`/teams/${teamId}/github/sync-runs/latest`),
  getMetrics: (teamId, milestoneId) => api.get(`/teams/${teamId}/metrics`, { milestoneId }),
};
