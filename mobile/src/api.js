import { API_URL } from './config';

let authToken = null;
let onUnauthorized = null;

export const setToken = (token) => { authToken = token; };
export const setOnUnauthorized = (fn) => { onUnauthorized = fn; };

const encode = (obj) =>
  Object.entries(obj)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');

function errorMessage(data, status) {
  const detail = data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail.length) {
    const e = detail[0];
    const field = e.loc?.[e.loc.length - 1];
    return field && field !== 'body' ? `${field}: ${e.msg}` : e.msg;
  }
  return `Something went wrong (error ${status}).`;
}

/**
 * Call the backend.
 *   api('/expenses')                                   GET
 *   api('/expenses', { method: 'POST', body: {...} })  JSON body
 *   api('/auth/login', { method: 'POST', form: {...} }) form body
 *   api('/expenses/search', { params: { q: 'pizza' } }) query string
 */
export async function api(path, { method = 'GET', body, form, formData, params } = {}) {
  let url = API_URL.replace(/\/+$/, '') + path;
  if (params) {
    const qs = encode(params);
    if (qs) url += `?${qs}`;
  }

  const headers = { Accept: 'application/json' };
  let payload;
  if (formData) {
    payload = formData; // the browser sets the multipart header itself
  } else if (form) {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    payload = encode(form);
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  let res;
  try {
    res = await fetch(url, { method, headers, body: payload });
  } catch {
    const err = new Error("Can't reach the server. Check the backend is running and port 8000 is Public.");
    err.network = true;
    throw err;
  }

  if (res.status === 204) return null;
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }

  if (!res.ok) {
    if (res.status === 401 && authToken && onUnauthorized) onUnauthorized();
    const err = new Error(errorMessage(data, res.status));
    err.status = res.status;
    throw err;
  }
  return data;
}
