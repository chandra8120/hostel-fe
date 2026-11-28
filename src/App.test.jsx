import { vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from './App';
import { setToken } from './services/session';
const account = { user: { _id: 'a1', name: 'Owner', role: 'owner' }, branches: [{ _id: 'b1', name: 'Main Hostel' }, { _id: 'b2', name: 'Second Hostel' }] };
beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  window.history.replaceState({}, '', '/');
  vi.stubGlobal('fetch', vi.fn());
});
afterEach(() => {
  vi.restoreAllMocks();
});
test('private routes redirect to the sign in screen without requesting private data', async () => {
  window.history.replaceState({}, '', '/students');
  render(<App />);
  expect(await screen.findByRole('heading', {
    name: 'Make yourself at home.'
  })).toBeInTheDocument();
  expect(global.fetch).not.toHaveBeenCalled();
});
test('sign in returns to requested screen and sends authorization without exposing identity numbers', async () => {
  window.history.replaceState({}, '', '/students');
  global.fetch.mockImplementation(async url => ({
    ok: true,
    status: 200,
    json: async () => url.endsWith('/admin/login') ? {
      token: 'test-token'
    } : url.endsWith('/admin/me') ? account : [{
      _id: 's1',
      name: 'Test Student',
      phone: '9876543210',
      adharCard: '123456789012',
      vacate: false,
      totalAmount: 5000,
      dueAmount: 1000,
      roomId: {
        roomNo: 101,
        floor: 0
      }
    }]
  }));
  render(<App />);
  fireEvent.change(await screen.findByLabelText('Phone number'), {
    target: {
      value: '98abc76543210'
    }
  });
  expect(screen.getByLabelText('Phone number')).toHaveValue('9876543210');
  fireEvent.change(screen.getByLabelText('Password', {
    exact: true
  }), {
    target: {
      value: 'password'
    }
  });
  fireEvent.click(screen.getByRole('button', {
    name: /Sign in to workspace/
  }));
  expect(await screen.findByText('Test Student')).toBeInTheDocument();
  expect(screen.queryByText('123456789012')).not.toBeInTheDocument();
  expect(screen.queryByText(/9012/)).not.toBeInTheDocument();
  expect(global.fetch).toHaveBeenLastCalledWith(expect.stringContaining('/students'), expect.objectContaining({
    headers: expect.objectContaining({
      Authorization: 'Bearer test-token'
    })
  }));
});
test('expired session redirects to sign in', async () => {
  setToken('expired');
  window.history.replaceState({}, '', '/students');
  global.fetch.mockResolvedValue({
    ok: false,
    status: 401,
    json: async () => ({})
  });
  render(<App />);
  expect(await screen.findByRole('heading', {
    name: 'Make yourself at home.'
  })).toBeInTheDocument();
  expect(sessionStorage.getItem('hostel-token')).toBeNull();
});
test('student search supports room zero and hides identity data', async () => {
  setToken('test');
  window.history.replaceState({}, '', '/students');
  global.fetch.mockImplementation(async url => ({
    ok: true,
    status: 200,
    json: async () => url.endsWith('/admin/me') ? account : [{
      _id: '1',
      name: 'Asha',
      phone: '9876543210',
      roomId: {
        roomNo: 0,
        floor: 0
      },
      adharCard: '123456789012'
    }]
  }));
  render(<App />);
  expect(await screen.findByText('Asha')).toBeInTheDocument();
  expect(screen.getByText('0')).toBeInTheDocument();
  fireEvent.change(screen.getByRole('textbox', {
    name: 'Search'
  }), {
    target: {
      value: 'missing'
    }
  });
  expect(screen.getByText('No records found')).toBeInTheDocument();
});
test('logout removes only application credentials', async () => {
  setToken('test');
  localStorage.setItem('unrelated', 'keep');
  window.history.replaceState({}, '', '/logout');
  render(<App />);
  expect(await screen.findByRole('heading', {
    name: 'Make yourself at home.'
  })).toBeInTheDocument();
  expect(localStorage.getItem('unrelated')).toBe('keep');
  expect(sessionStorage.getItem('hostel-token')).toBeNull();
});
test('room editing loads the correct record and sends numeric PATCH fields', async () => {
  setToken('test');
  window.history.replaceState({}, '', '/edit-room/r1');
  global.fetch.mockImplementation(async (_url, options) => ({
    ok: true,
    status: 200,
    json: async () => _url.endsWith('/admin/me') ? account : options.method === 'PATCH' ? {} : [{
      _id: 'r1',
      roomNo: 101,
      floor: 0,
      beds: 3,
      sharing: 3,
      amount: 5000,
      facilities: ['Wi-Fi']
    }]
  }));
  render(<App />);
  expect(await screen.findByDisplayValue('101')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Rent amount (₹)'), {
    target: {
      value: '5500'
    }
  });
  fireEvent.click(screen.getByRole('button', {
    name: /Save changes/
  }));
  await waitFor(() => expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('/rooms/r1'), expect.objectContaining({
    method: 'PATCH',
    body: JSON.stringify({
      roomNo: 101,
      floor: 0,
      beds: 3,
      sharing: 3,
      amount: 5500,
      facilities: ['Wi-Fi']
    })
  })));
});
