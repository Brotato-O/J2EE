import { API_URL } from '../api/authApi';

const axiosClient = {
  post: async <T = unknown>(url: string, body?: unknown): Promise<{ data: T }> => {
    const token = localStorage.getItem('token');
    const cleanUrl = url.startsWith('/') ? url : `/${url}`;

    const response = await fetch(`${API_URL}${cleanUrl}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        (data as { message?: string })?.message || 'Yêu cầu thất bại'
      );
    }

    return { data: data as T };
  },
};

export default axiosClient;
