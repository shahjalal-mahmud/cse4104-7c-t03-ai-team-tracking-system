import { api } from './client.js';

export const aiApi = {
  request: (submissionId) => api.post(`/submissions/${submissionId}/ai-reviews`),
  list: (submissionId) => api.get(`/submissions/${submissionId}/ai-reviews`),
  get: (reviewId) => api.get(`/ai-reviews/${reviewId}`),
  dismiss: (reviewId) => api.post(`/ai-reviews/${reviewId}/dismiss`),
};