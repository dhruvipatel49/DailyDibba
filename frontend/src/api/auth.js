import { apiFetch } from './client.js';

export async function login(email, password) {
  return apiFetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function register(data) {
  return apiFetch('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getMe() {
  return apiFetch('/api/auth/me');
}

export async function updateMe(data) {
  return apiFetch('/api/auth/me', {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function changePassword(currentPassword, newPassword) {
  return apiFetch('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function getMyReviews() {
  return apiFetch('/api/auth/reviews');
}

export async function getAddresses() {
  return apiFetch('/api/auth/addresses');
}

export async function createAddress(data) {
  return apiFetch('/api/auth/addresses', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateAddress(id, data) {
  return apiFetch(`/api/auth/addresses/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteAddress(id) {
  return apiFetch(`/api/auth/addresses/${id}`, {
    method: 'DELETE',
  });
}

