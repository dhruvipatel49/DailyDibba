import { apiFetch } from './client.js';

/**
 * Upload an image file to POST /api/uploads/image (multipart field "image").
 * @param {File} file
 * @param {'dish' | 'avatar'} [kind]
 * @returns {Promise<{url: string}>}
 */
export async function uploadImage(file, kind = 'dish') {
  const formData = new FormData();
  formData.append('image', file);
  const qs = kind === 'avatar' ? '?kind=avatar' : '';
  return apiFetch(`/api/uploads/image${qs}`, {
    method: 'POST',
    body: formData,
  });
}
