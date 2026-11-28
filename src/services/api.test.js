import { vi } from 'vitest';
import { api } from './api';
import { setToken, clearSession, getToken } from './session';
beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn());
});
test('rejects invalid credentials', () => {
  expect(() => setToken(undefined)).toThrow();
  expect(() => setToken('undefined')).toThrow();
});
test('clears credentials without clearing unrelated storage', () => {
  localStorage.setItem('other', 'safe');
  setToken('secret');
  clearSession();
  expect(getToken()).toBeNull();
  expect(localStorage.getItem('other')).toBe('safe');
});
test('handles network failures without logging credentials', async () => {
  global.fetch.mockRejectedValue(new TypeError('network'));
  await expect(api('/rooms')).rejects.toThrow('Unable to reach the server');
});
test('non-JSON errors get a usable message', async () => {
  global.fetch.mockResolvedValue({
    ok: false,
    status: 502,
    json: async () => {
      throw new Error();
    }
  });
  await expect(api('/rooms')).rejects.toThrow('Request failed');
});
test('public login failure does not clear an existing session', async () => {
  setToken('existing');
  global.fetch.mockResolvedValue({
    ok: false,
    status: 401,
    json: async () => ({})
  });
  await expect(api('/admin/login', {
    method: 'POST',
    body: {
      phone: '123',
      password: 'bad'
    }
  })).rejects.toThrow();
  expect(getToken()).toBe('existing');
});

test('authorization denial preserves the admin session while expired authentication clears it', async () => {
  setToken('existing');
  global.fetch.mockResolvedValue({ ok: false, status: 403, json: async () => ({}) });
  await expect(api('/reports')).rejects.toThrow('permission');
  expect(getToken()).toBe('existing');
  global.fetch.mockResolvedValue({ ok: false, status: 401, json: async () => ({}) });
  await expect(api('/reports')).rejects.toThrow('sign in again');
  expect(getToken()).toBeNull();
});
