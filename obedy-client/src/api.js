import { API_URL } from './config';

const TOKEN_KEY = 'obedy_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}, token = null) {
  const url = `${API_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(url, {
    ...options,
    headers,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = data?.error?.message || `Ошибка ${res.status}`;
    throw new Error(msg);
  }
  if (data && data.ok === true && 'data' in data) return data.data;
  throw new Error(data?.error?.message || 'Неожиданный формат ответа API');
}

export const api = {
  getBranches: () => request('/api/public/branches'),
  getMenuDay: (params = {}) => {
    const sp = new URLSearchParams();
    if (params.date) sp.set('date', params.date);
    if (params.branchId) sp.set('branchId', params.branchId);
    return request(`/api/public/menu-day?${sp}`);
  },
  createDeliveryOrder: (body, branchId, token) =>
    request(
      '/api/public/delivery-orders',
      {
        method: 'POST',
        body: JSON.stringify({ ...body, ...(branchId ? { branchId } : {}) }),
      },
      token
    ),
  register: (data) =>
    request('/api/public/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data) =>
    request('/api/public/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  getMe: (token) => request('/api/public/auth/me', {}, token),
  getMyOrders: (token) => request('/api/public/orders/me', {}, token),
  updateProfile: (data, token) =>
    request('/api/public/auth/profile', { method: 'PUT', body: JSON.stringify(data) }, token),
};
