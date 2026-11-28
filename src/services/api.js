import { API_URL } from '../api.config';
import { getToken, clearSession } from './session';

export async function api(path, {
  body,
  raw = false,
  authToken,
  ...options
} = {}) {
  let response;
  const token = path.startsWith('/public/') ? null : authToken === undefined ? getToken() : authToken;
  try {
    response = await fetch(API_URL + path, {
      ...options,
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      headers: {
        Accept: 'application/json',
        ...(body ? {
          'Content-Type': 'application/json'
        } : {}),
        ...(token ? {
          Authorization: 'Bearer ' + token
        } : {})
        ,...(sessionStorage.getItem('hostel-branch') ? { 'X-Branch-Id': sessionStorage.getItem('hostel-branch') } : {})
      },
      ...(body ? {
        body: JSON.stringify(body)
      } : {})
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Unable to reach the server. Check your connection and try again.');
  }
  if (response.status === 401 && path !== '/admin/login' && !path.startsWith('/portal/')) clearSession();
  if (raw && response.ok) return response.blob();
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(response.status === 401 && path === '/portal/login' ? data?.message || 'Unable to sign in.' : response.status === 401 ? 'Please sign in again. Your session may have expired.' : response.status === 403 && path !== '/admin/signup' ? 'You do not have permission for this action.' : data?.message || 'Request failed. Please try again.');
  return data;
}
