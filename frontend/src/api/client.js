const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');
export const TOKEN_KEY = 'courselens_token';

export class ApiError extends Error {
  constructor({ code, message, details, status }) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.details = details;
    this.status = status;
  }
}

function buildUrl(path, query) {
  const params = new URLSearchParams();
  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.append(key, value);
  });
  const qs = params.toString();
  return `${BASE_URL}${path}${qs ? `?${qs}` : ''}`;
}

function handleExpiredSession() {
  localStorage.removeItem(TOKEN_KEY);
  if (window.location.pathname !== '/login') window.location.assign('/login?reason=expired');
}

async function request(method, path, { query, body, formData } = {}) {
  const headers = { Accept: 'application/json' };
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (formData) {
    payload = formData; // browser sets the multipart Content-Type
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(buildUrl(path, query), { method, headers, body: payload });
  } catch {
    throw new ApiError({ code: 'NETWORK_ERROR', message: 'Cannot reach the server.', status: 0 });
  }

  // eslint-disable-next-line no-useless-assignment
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }

  if (res.ok && json?.success) return { data: json.data ?? null, meta: json.meta ?? null };

  const err = json?.error ?? {};
  const apiError = new ApiError({
    code: err.code ?? 'HTTP_ERROR',
    message: err.message ?? `Request failed (${res.status}).`,
    details: err.details,
    status: res.status,
  });
  const isLogin = method === 'POST' && path === '/auth/login';
  if (res.status === 401 && apiError.code === 'UNAUTHENTICATED' && !isLogin) handleExpiredSession();
  throw apiError;
}

export const api = {
  get: (path, query) => request('GET', path, { query }),
  post: (path, body) => request('POST', path, { body }),
  put: (path, body) => request('PUT', path, { body }),
  patch: (path, body) => request('PATCH', path, { body }),
  delete: (path) => request('DELETE', path),
  upload: (path, formData, method = 'POST') => request(method, path, { formData }),
};
