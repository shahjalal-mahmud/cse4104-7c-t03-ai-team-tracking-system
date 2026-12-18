import { api } from './client.js';

export const courseApi = {
  get: () => api.get('/course'),
};
