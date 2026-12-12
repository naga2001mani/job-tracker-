import axios from 'axios';

function getTokenKey(portalOverride) {
  const isAdmin =
    portalOverride !== undefined
      ? portalOverride === 'admin'
      : window.location.pathname.startsWith('/admin');
  return isAdmin ? 'jt_admin_token' : 'jt_user_token';
}

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5001/api' : '/api'),
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem(getTokenKey());
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    const key = getTokenKey();
    if (error.response?.status === 401 && localStorage.getItem(key)) {
      localStorage.removeItem(key);
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export function getStoredToken(portalOverride) {
  return localStorage.getItem(getTokenKey(portalOverride));
}

export function setStoredToken(token, portalOverride) {
  const key = getTokenKey(portalOverride);
  if (token) {
    localStorage.setItem(key, token);
  } else {
    localStorage.removeItem(key);
  }
}

export const authAPI = {
  register: (payload) => API.post('/auth/register', payload),
  login: (payload) => API.post('/auth/login', payload),
  me: () => API.get('/auth/me'),
  updateProfile: (payload) => API.patch('/auth/profile', payload),
};

export const applicationsAPI = {
  list: (params) => API.get('/applications', { params }),
  get: (id) => API.get(`/applications/${id}`),
  create: (data) => API.post('/applications', data),
  update: (id, data) => API.put(`/applications/${id}`, data),
  remove: (id) => API.delete(`/applications/${id}`),
  seedSamples: () => API.post('/applications/seed-samples'),
};

export const tasksAPI = {
  list: () => API.get('/tasks'),
  create: (data) => API.post('/tasks', data),
  update: (id, data) => API.patch(`/tasks/${id}`, data),
  remove: (id) => API.delete(`/tasks/${id}`),
};

export const analyticsAPI = {
  userSummary: () => API.get('/analytics/user'),
};

export const adminAPI = {
  overview: () => API.get('/admin/overview'),
  listUsers: (params) => API.get('/admin/users', { params }),
  getUser: (id) => API.get(`/admin/users/${id}`),
  createUser: (data) => API.post('/admin/users', data),
  updateUser: (id, data) => API.patch(`/admin/users/${id}`, data),
  deleteUser: (id) => API.delete(`/admin/users/${id}`),
  listApplications: (params) => API.get('/admin/applications', { params }),
  createApplication: (data) => API.post('/admin/applications', data),
  updateApplication: (id, data) => API.put(`/admin/applications/${id}`, data),
  deleteApplication: (id) => API.delete(`/admin/applications/${id}`),
  listAuditLogs: (params) => API.get('/admin/audit-logs', { params }),
};

export default API;
