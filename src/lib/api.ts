const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

function getToken() {
  return localStorage.getItem('extasy_token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

export const api = {
  register: (data: { email: string; password: string; name: string }) =>
    request<{ user: any; token: string }>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data: { email: string; password: string }) =>
    request<{ user: any; token: string }>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  me: () => request<{ user: any }>('/auth/me'),

  getProducts: (params?: Record<string, string>) => {
    const q = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<any[]>(`/products${q}`);
  },
  getProductBySlug: (slug: string) => request<any>(`/products/slug/${slug}`),
  adminGetAll: () => request<any[]>('/products/admin/all'),
  createProduct: (formData: FormData) => request<any>('/products', { method: 'POST', body: formData }),
  updateProduct: (id: number, formData: FormData) => request<any>(`/products/${id}`, { method: 'PUT', body: formData }),
  deleteProduct: (id: number) => request(`/products/${id}`, { method: 'DELETE' }),

  getStats: () => request<any>('/admin/stats'),
  getUsers: () => request<any[]>('/admin/users'),
  getOrders: () => request<any[]>('/admin/orders'),
  getPayments: () => request<any>('/orders/admin/payments'),

  createCheckout: (data: {
    email: string;
    name?: string;
    phone?: string;
    address?: any;
    items: any[];
  }) => request<{ orderId: number; orderNumber: string; checkoutUrl: string; amount: number }>('/orders/checkout', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  getOrderStatus: (orderNumber: string) =>
    request<{ orderNumber: string; status: string; total: number; paid: boolean; paidAt: string | null }>(
      `/orders/status/${orderNumber}`
    ),
};

export function mediaUrl(path: string) {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  const base = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/\/api$/, '');
  return `${base}${path.startsWith('/') ? path : '/' + path}`;
}
