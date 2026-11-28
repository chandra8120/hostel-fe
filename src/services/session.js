const listeners = new Set();

export const getToken = () => sessionStorage.getItem('hostel-token');

export function subscribeSession(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notifySession() {
  listeners.forEach(listener => listener());
}

export function setToken(token) {
  if (typeof token !== 'string' || !token.trim() || token === 'undefined') {
    throw new Error('The server did not return a valid session.');
  }
  sessionStorage.setItem('hostel-token', token);
  localStorage.removeItem('token');
  notifySession();
}

export function clearSession() {
  sessionStorage.removeItem('hostel-token');
  sessionStorage.removeItem('hostel-branch');
  localStorage.removeItem('token');
  notifySession();
}
