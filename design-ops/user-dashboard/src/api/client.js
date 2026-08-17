const BASE = import.meta.env.VITE_API_URL || '/api';

function token() { return localStorage.getItem('do_token'); }

async function req(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
    },
    body: body != null ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || res.statusText);
  }
  return res.json();
}

function qs(params) {
  const p = Object.fromEntries(Object.entries(params ?? {}).filter(([, v]) => v != null && v !== ''));
  return Object.keys(p).length ? '?' + new URLSearchParams(p) : '';
}

export const api = {
  login:      (data)       => req('POST', '/auth/login', data),
  loginGoogle:(data)       => req('POST', '/auth/google', data),
  me:         ()           => req('GET',  '/auth/me'),

  getTasks:   (params)     => req('GET',  `/tasks${qs(params)}`),
  createTask: (data)       => req('POST', '/tasks', data),
  updateTask: (id, data)   => req('PATCH', `/tasks/${id}`, data),
  deleteTask: (id)         => req('DELETE', `/tasks/${id}`),
};
