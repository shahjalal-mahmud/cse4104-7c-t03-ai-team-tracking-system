import { api } from './client.js';

export const milestoneApi = {
  list: (query) => api.get('/milestones', query),
  get: (id) => api.get(`/milestones/${id}`),
  create: (body) => api.post('/milestones', body),
  update: (id, body) => api.patch(`/milestones/${id}`, body),
  remove: (id) => api.delete(`/milestones/${id}`),
  setDocuments: (id, documents) => api.put(`/milestones/${id}/documents`, { documents }),
  setRubric: (id, criteria) => api.put(`/milestones/${id}/rubric`, { criteria }),
  publish: (id) => api.post(`/milestones/${id}/publish`),
  unpublish: (id) => api.post(`/milestones/${id}/unpublish`),
  dashboard: (id, query) => api.get(`/milestones/${id}/dashboard`, query),
};
