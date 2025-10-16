import http from '@/plugins/http';

export async function login(username, password) {
  const form = new URLSearchParams({ username, password });
  const { data } = await http.post('/token', form, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });
  return { token: data.access_token };
}

export async function fetchMe() {
  const { data } = await http.get('/me');
  return data; // { id, email, full_name, is_admin }
}

export async function register({ email, password, full_name, is_admin = false }) {
  return http.post('/register', { email, password, full_name, is_admin });
}