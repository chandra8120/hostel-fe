import { vi } from 'vitest';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../App';
import { setToken } from '../services/session';
const branches = [{ _id: 'b1', name: 'Main Hostel', slug: 'main' }, { _id: 'b2', name: 'Second Hostel', slug: 'second' }];
const student = { _id: 's1', name: 'Asha', phone: '9876543210', roomId: { roomNo: 101 }, bedNo: 1, totalAmount: 1000, paidAmount: 200, dueAmount: 800, vacateDate: null };
function mockApi(routes, role = 'owner') {
  global.fetch.mockImplementation(async (url, options = {}) => {
    const path = new URL(url).pathname;
    const entry = path === '/admin/me' ? { user: { _id: 'a1', name: 'Owner', role }, branches } : routes[path];
    if (entry === undefined) throw new Error('Unexpected request: ' + path);
    const result = typeof entry === 'function' ? await entry(options, new URL(url)) : entry;
    return { ok: !result?.errorStatus, status: result?.errorStatus || 200, json: async () => result };
  });
}
let sockets;
class TestWebSocket extends EventTarget {
  constructor() {
    super();
    sockets.push(this);
  }

  send = vi.fn();
  close() {}
}
beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  window.history.replaceState({}, '', '/');
  vi.stubGlobal('fetch', vi.fn());
  vi.stubGlobal('WebSocket', TestWebSocket);
  sockets = [];
});
test('vacated students are excluded from active view and available in the vacated filter', async () => {
  setToken('admin'); window.history.replaceState({}, '', '/students');
  mockApi({ '/students': [student, { ...student, _id: 's2', name: 'Vacated Student', vacateDate: '2026-01-01' }] });
  render(<App />);
  expect(await screen.findByText('Asha')).toBeInTheDocument();
  expect(screen.queryByText('Vacated Student')).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Student status'), { target: { value: 'vacated' } });
  expect(screen.getByText('Vacated Student')).toBeInTheDocument();
  expect(screen.queryByText('Asha')).not.toBeInTheDocument();
});
test('branch switching refetches records with the selected branch header', async () => {
  setToken('admin'); window.history.replaceState({}, '', '/students');
  mockApi({ '/students': options => [{ ...student, name: options.headers['X-Branch-Id'] === 'b2' ? 'Second Branch Student' : 'Asha' }] });
  render(<App />); await screen.findByText('Asha');
  fireEvent.change(screen.getByLabelText('Branch'), { target: { value: 'b2' } });
  expect(await screen.findByText('Second Branch Student')).toBeInTheDocument();
  expect(screen.queryByText('Asha')).not.toBeInTheDocument();
});
test('staff cannot open management forms and does not see owner settings', async () => {
  setToken('staff'); window.history.replaceState({}, '', '/add-student');
  mockApi({}, 'staff'); render(<App />);
  expect(await screen.findByText('This screen requires owner or manager access.')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledTimes(1);
});
test('first owner without branches can create their first branch', async () => {
  setToken('owner');
  global.fetch.mockImplementation(async url => ({ ok: true, status: 200, json: async () => url.endsWith('/admin/me') ? { user: { name: 'Owner', role: 'owner' }, branches: [] } : [] }));
  render(<App />);
  expect(await screen.findByRole('heading', { name: 'Create a branch' })).toBeInTheDocument();
  expect(screen.getByLabelText('Public page slug (e.g. sunshine-hostel)')).toBeInTheDocument();
});
test('public hostel enquiry sends no administrator bearer token', async () => {
  setToken('secret-admin'); window.history.replaceState({}, '', '/hostel/main');
  mockApi({ '/public/hostels/main': { name: 'Sunshine Hostel', address: 'Hyderabad', phone: '9876543210', description: 'A place to belong.', facilities: ['Wi-Fi'], photos: [] }, '/public/hostels/main/admissions': { message: 'Enquiry received' } });
  render(<App />);
  expect(await screen.findByRole('heading', { name: 'Sunshine Hostel' })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'New Student' } });
  fireEvent.change(screen.getByLabelText('Phone'), { target: { value: '9876543210' } });
  fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Need a room' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send enquiry' }));
  expect(await screen.findByText('Enquiry received')).toBeInTheDocument();
  const request = global.fetch.mock.calls.find(([url]) => url.endsWith('/admissions'));
  expect(request[1].headers.Authorization).toBeUndefined();
});
test('student portal uses its own session and supports complaints', async () => {
  sessionStorage.setItem('hostel-student-token', 'student-session'); window.history.replaceState({}, '', '/student');
  mockApi({ '/portal/me': { student, branch: { name: 'Main Hostel', noticeDays: 30, phone: '9876543210' } }, '/portal/complaints': options => options.method === 'POST' ? { message: 'Complaint submitted' } : [] });
  render(<App />);
  expect(await screen.findByRole('heading', { name: 'Asha' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Complaints' }));
  const title = await screen.findByLabelText('Title');
  fireEvent.change(title, { target: { value: 'Wi-Fi issue' } });
  fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'wifi' } });
  fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'No connection' } });
  fireEvent.click(screen.getByRole('button', { name: 'Submit complaint' }));
  await waitFor(() => expect(global.fetch.mock.calls.some(([url, options]) => url.endsWith('/portal/complaints') && options.method === 'POST' && options.headers.Authorization === 'Bearer student-session')).toBe(true));
  expect(sessionStorage.getItem('hostel-token')).toBeNull();
});
test('Telugu preference updates workspace navigation and form labels', async () => {
  setToken('admin'); window.history.replaceState({}, '', '/students'); mockApi({ '/students': [] });
  render(<App />); await screen.findByRole('heading', { name: 'Students' });
  fireEvent.change(screen.getByLabelText('Language / భాష'), { target: { value: 'te' } });
  expect(screen.getByRole('link', { name: 'విద్యార్థులు' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'విద్యార్థులు' })).toBeInTheDocument();
  expect(localStorage.getItem('hostel-language')).toBe('te');
});
test('student registration accepts optional photo and sends correct admission balance inputs', async () => {
  setToken('admin'); window.history.replaceState({}, '', '/add-student');
  mockApi({ '/rooms': [{ _id: 'r1', roomNo: 101, floor: 0, sharing: 2, status: 'available' }], '/students': { message: 'Created' } });
  render(<App />);
  const name = await screen.findByLabelText('Full name');
  await screen.findByRole('option', { name: /Room 101/ });
  for (const [label, value] of [['Full name', 'Asha'], ['Phone number', '9876543210'], ['Aadhaar number', '123456789012'], ['Permanent address', 'Hyderabad'], ['Date of joining', '2026-01-01'], ['Total fee (₹)', '1000'], ['Due amount (₹)', '800'], ['Security deposit (₹)', '3000']]) fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fireEvent.change(screen.getByLabelText('Room'), { target: { value: 'r1' } });
  fireEvent.click(screen.getByRole('button', { name: 'Register student' }));
  await waitFor(() => expect(global.fetch.mock.calls.some(([url, options]) => url.endsWith('/students') && options.method === 'POST')).toBe(true));
  const body = JSON.parse(global.fetch.mock.calls.find(([url, options]) => url.endsWith('/students') && options.method === 'POST')[1].body);
  expect(body).toMatchObject({ totalAmount: 1000, dueAmount: 800, deposit: 3000, photo: '' });
});

test.each([false, true])('student opens the normal portal (skip setup: %s)', async skip => {
  window.history.replaceState({}, '', '/student');
  mockApi({
    '/portal/login': options => {
      expect(JSON.parse(options.body)).toEqual({ phone: student.phone, password: 'temporary-password' });
      return { token: 'setup-session', passwordChangeRequired: true };
    },
    '/portal/password/defer': options => {
      expect(options.headers.Authorization).toBe('Bearer setup-session');
      return { token: 'student-session' };
    },
    '/portal/password/setup': options => {
      expect(options.headers.Authorization).toBe('Bearer setup-session');
      expect(JSON.parse(options.body)).toEqual({ password: 'new-password', confirmPassword: 'new-password' });
      return { token: 'student-session' };
    },
    '/portal/me': options => {
      expect(options.headers.Authorization).toBe('Bearer student-session');
      return { student, branch: { name: 'Main Hostel', noticeDays: 30, phone: student.phone } };
    },
  });
  render(<App />);
  fireEvent.change(await screen.findByLabelText('Phone number'), { target: { value: student.phone } });
  expect(screen.queryByLabelText('Branch slug')).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'temporary-password' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

  expect(await screen.findByRole('heading', { name: 'Set your password' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Overview' })).not.toBeInTheDocument();
  expect(global.fetch.mock.calls.some(([url]) => url.endsWith('/portal/me'))).toBe(false);
  if (skip) {
    fireEvent.click(screen.getByRole('button', { name: 'Skip for now' }));
  } else {
    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'new-password' } });
    fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'new-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save and continue' }));
  }

  expect(await screen.findByRole('heading', { name: 'Asha' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Overview' })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Room assignment' })).toHaveTextContent('101');
  expect(screen.getByRole('region', { name: 'Admission balance' })).toHaveTextContent('800');
  expect(window.location.pathname).toBe('/student/home');
  expect(screen.queryByRole('heading', { name: 'Set your password' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Change password' }));
  expect(screen.getByLabelText('Current password')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Main Hostel', level: 1 })).toBeInTheDocument();
  expect(screen.getByLabelText('New password')).toBeInTheDocument();
});

test('hostel registration creates a workspace and prefills the owner login', async () => {
  mockApi({
    '/admin/signup': options => {
      expect(options.headers.Authorization).toBeUndefined();
      expect(JSON.parse(options.body)).toEqual({
        name: 'New Owner', phone: '9876543210', password: 'Hostel1!',
        branchName: 'Sunrise Hostel', address: 'Hyderabad', branchPhone: '+919876543211'
      });
      return { message: 'Hostel registered' };
    },
  });
  window.history.replaceState({}, '', '/login');
  render(<App />);
  fireEvent.click(await screen.findByRole('link', { name: 'Register your hostel' }));
  const ownerName = await screen.findByLabelText('Owner name');
  expect(screen.getByLabelText('Hostel name (required)')).toBeRequired();
  fireEvent.change(ownerName, { target: { value: 'New Owner' } });
  for (const [label, value] of [['Owner phone number', '98abc76543210'], ['Hostel contact phone (optional)', '+91abc9876543211'], ['Password', 'hostel1!'], ['Confirm password', 'hostel1!'], ['Hostel name (required)', '  Sunrise Hostel  '], ['Hostel address', 'Hyderabad']]) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
  expect(screen.getByLabelText('Owner phone number')).toHaveValue('9876543210');
  expect(screen.getByLabelText('Hostel contact phone (optional)')).toHaveValue('+919876543211');
  fireEvent.click(screen.getByRole('button', { name: 'Register hostel' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Use at least 8 characters');
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Hostel1!' } });
  fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'Hostel1!' } });
  fireEvent.click(screen.getByRole('button', { name: 'Register hostel' }));
  expect(await screen.findByText('Hostel registered. Sign in with your owner account.')).toBeInTheDocument();
  expect(screen.getByLabelText('Phone number')).toHaveValue('9876543210');
});

test('student meal opt-out restricts meal dates to the server window', async () => {
  sessionStorage.setItem('hostel-student-token', 'student-session');
  window.history.replaceState({}, '', '/student');
  const records = [{ _id: 'past', date: '2026-03-01', meal: 'lunch' }];
  mockApi({
    '/portal/me': { student, branch: { name: 'Main Hostel' } },
    '/portal/meal-opt-outs': { records, minDate: '2026-03-02', maxDate: '2026-03-31' },
  });
  render(<App />);
  await screen.findByRole('heading', { name: 'Asha' });
  fireEvent.click(screen.getByRole('button', { name: 'Meal opt-outs' }));
  const date = await screen.findByLabelText('Date');
  expect(date).toHaveAttribute('min', '2026-03-02');
  expect(date).toHaveAttribute('max', '2026-03-31');
  fireEvent.change(date, { target: { value: '2026-03-01' } });
  expect(date.validity.rangeUnderflow).toBe(true);
  expect(screen.queryByRole('button', { name: 'Restore meal' })).not.toBeInTheDocument();
});

test('student receives a live notice and can open the updated Notices section', async () => {
  sessionStorage.setItem('hostel-student-token', 'student-session');
  window.history.replaceState({}, '', '/student');
  const notice = { _id: 'n1', title: 'Water supply', message: 'Water resumes at 6 pm.', createdAt: '2026-03-01T12:00:00Z' };
  mockApi({
    '/portal/me': { student, branch: { name: 'Main Hostel' } },
    '/portal/notices/n1': notice,
    '/portal/notices': [notice],
  });
  render(<App />);
  await screen.findByRole('heading', { name: 'Asha' });
  const [socket] = sockets;
  act(() => {
    socket.dispatchEvent(new Event('open'));
    socket.dispatchEvent(new MessageEvent('message', { data: JSON.stringify({ type: 'notice:published', id: 'n1' }) }));
  });
  expect(socket.send).toHaveBeenCalledWith(JSON.stringify({ token: 'student-session' }));
  expect(await screen.findByText('New hostel notice')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'View notices' }));
  expect(await screen.findByText('Water resumes at 6 pm.')).toBeInTheDocument();
});

test('admin Meals can change the preparation date and edit a day from its menu card', async () => {
  setToken('admin');
  window.history.replaceState({}, '', '/meals');
  let monday = { day: 'monday', breakfast: 'Idli', lunch: 'Rice', dinner: 'Roti' };
  mockApi({
    '/menus': () => [monday],
    '/menus/monday': options => {
      monday = { ...monday, ...JSON.parse(options.body) };
      return monday;
    },
    '/meal-opt-outs': (_, url) => ({
      date: url.searchParams.get('date'),
      records: [],
      estimates: { breakfast: 9, lunch: 8, dinner: 7 },
    }),
  });
  render(<App />);
  const date = await screen.findByLabelText('Preparation date');
  fireEvent.change(date, { target: { value: '2026-11-30' } });
  expect(await screen.findByText('Monday, 30 November 2026')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Next day' }));
  expect(date).toHaveValue('2026-12-01');
  await waitFor(() => expect(global.fetch.mock.calls.some(([url]) => url.includes('/meal-opt-outs?date=2026-12-01'))).toBe(true));
  fireEvent.click(await screen.findByRole('button', { name: 'Edit Monday menu' }));
  expect(screen.getByLabelText('Breakfast')).toHaveValue('Idli');
  fireEvent.change(screen.getByLabelText('Breakfast'), { target: { value: 'Dosa' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save menu' }));
  expect(await screen.findByText('Dosa')).toBeInTheDocument();
});

test('admin Reports updates the monthly report and labels current branch figures separately', async () => {
  setToken('admin');
  window.history.replaceState({}, '', '/reports');
  mockApi({ '/reports': (_, url) => ({
    month: Number(url.searchParams.get('month')),
    year: Number(url.searchParams.get('year')),
    collections: 1250, expenses: 450, netCashFlow: 800,
    activeStudents: 4, vacantBeds: 2, outstanding: 200, depositLiability: 400,
    openComplaints: 1, occupancy: 67, occupiedBeds: 4, beds: 6, rooms: 2,
  }) });
  render(<App />);
  const month = await screen.findByLabelText('Reporting month');
  fireEvent.change(month, { target: { value: '2026-11' } });
  fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
  expect(month).toHaveValue('2026-12');
  await waitFor(() => expect(global.fetch.mock.calls.some(([url]) => url.includes('/reports?month=12&year=2026'))).toBe(true));
  expect(await screen.findByRole('heading', { name: 'Monthly cash flow' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Current branch snapshot' })).toBeInTheDocument();
  expect(screen.getByRole('progressbar', { name: 'Bed occupancy' })).toHaveAttribute('value', '67');
  expect(screen.getByText('Exports include branch records across all dates.')).toBeInTheDocument();
});

test('fee ledger opens the payment form with the right student and monthly fee', async () => {
  setToken('admin');
  window.history.replaceState({}, '', '/fees');
  const fee = { _id: 'f1', studentId: student, year: 2026, month: 11, amount: 1000, paidAmount: 200, status: 'pending' };
  const unrelated = { ...fee, _id: 'f2', studentId: { _id: 's2', name: 'Another student' }, amount: 450, paidAmount: 450, status: 'paid' };
  const payment = { _id: 'p1', studentId: student, feeId: fee._id, amount: 250.5, method: 'cash', receiptNo: 'HM-123', createdAt: '2026-11-28T08:00:00Z' };
  let paid = false;
  mockApi({
    '/fees': [fee, unrelated],
    '/students': [student],
    '/payments': options => {
      if (options.method === 'POST') {
        expect(JSON.parse(options.body)).toEqual({
          studentId: student._id, feeId: fee._id, amount: 250.5, method: 'cash', requestId: expect.any(String),
        });
        paid = true;
        return payment;
      }
      return paid ? [payment] : [];
    },
    '/payments/p1/receipt': { payment, branch: branches[0] },
  });
  render(<App />);
  await screen.findByText('Partially paid');
  fireEvent.change(screen.getByLabelText('Fee status'), { target: { value: 'pending' } });
  expect(screen.queryByText('Another student')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('link', { name: 'Record payment' }));
  const balance = await screen.findByLabelText('Apply payment to');
  expect(screen.getByLabelText('Student')).toHaveValue(student._id);
  expect(balance).toHaveValue(fee._id);
  fireEvent.change(screen.getByLabelText(/^Amount/), { target: { value: '250.50' } });
  fireEvent.change(screen.getByLabelText('Payment method', { selector: 'form select' }), { target: { value: 'cash' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save payment' }));
  expect(await screen.findByText('Payment recorded. Receipt HM-123')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'View new receipt' }));
  expect(await screen.findByRole('region', { name: 'Payment receipt' })).toHaveTextContent('250.5');
});

const operationsDate = '2026-11-28T09:00:00Z';
function openAdminOperations(path, routes) {
  setToken('admin');
  window.history.replaceState({}, '', path);
  mockApi(routes);
  render(<App />);
}

test('admin can update and filter complaints', async () => {
  let complaint = { _id: 'c1', studentId: student, title: 'Broken fan', description: 'Fan stops after a minute', category: 'electrical', status: 'open' };
  openAdminOperations('/complaints', {
    '/complaints': () => [complaint],
    '/complaints/c1': options => (complaint = { ...complaint, ...JSON.parse(options.body) }),
  });
  fireEvent.click(await screen.findByRole('button', { name: 'Update complaint' }));
  fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'resolved' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save update' }));
  expect(await screen.findByText('Complaint updated.')).toBeInTheDocument();
  fireEvent.click(await screen.findByRole('button', { name: 'Resolved (1)' }));
  expect(screen.getByText('Broken fan')).toBeInTheDocument();
});

test('admin can publish a notice and view active cards', async () => {
  let notices = [{ _id: 'n1', title: 'Old announcement', message: 'Old message', createdAt: operationsDate, expiresAt: '2020-01-01T00:00:00Z' }];
  openAdminOperations('/notices', {
    '/notices': options => {
      if (options.method !== 'POST') return notices;
      const notice = { _id: 'n2', createdAt: operationsDate, ...JSON.parse(options.body) };
      notices = [notice, ...notices];
      return notice;
    },
  });
  fireEvent.click(await screen.findByRole('button', { name: 'Publish notice' }));
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Water supply' } });
  fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Water resumes after lunch' } });
  fireEvent.click(screen.getByRole('button', { name: 'Publish to students' }));
  expect(await screen.findByRole('heading', { name: 'Water supply' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Active (1)' }));
  expect(screen.queryByRole('heading', { name: 'Old announcement' })).not.toBeInTheDocument();
});

test('visitor checkout updates the visitor log', async () => {
  let visitor = { _id: 'v1', studentId: student, name: 'Meera', checkedInAt: operationsDate };
  openAdminOperations('/visitors', {
    '/visitors': () => [visitor],
    '/visitors/v1/checkout': () => (visitor = { ...visitor, checkedOutAt: operationsDate }),
  });
  fireEvent.click(await screen.findByRole('button', { name: 'Check out' }));
  expect(await screen.findByRole('button', { name: 'Checked out (1)' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Check out' })).not.toBeInTheDocument();
});

test('approved leave can be marked returned', async () => {
  let leave = { _id: 'l1', studentId: student, reason: 'Family visit', from: operationsDate, until: '2026-11-29T09:00:00Z', status: 'pending' };
  openAdminOperations('/leaves', {
    '/leaves': () => [leave],
    '/leaves/l1': options => (leave = { ...leave, ...JSON.parse(options.body) }),
  });
  fireEvent.click(await screen.findByRole('button', { name: 'Approve' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Mark returned' }));
  expect(await screen.findByRole('button', { name: 'Returned (1)' })).toBeInTheDocument();
});

test('Expenses filters history and shows a saved record in the expense month', async () => {
  setToken('admin');
  window.history.replaceState({}, '', '/expenses');
  let expenses = [
    { _id: 'e1', title: 'Kitchen supplies', category: 'groceries', amount: 850, date: '2026-11-28T00:00:00Z' },
    { _id: 'e2', title: 'Building rent', category: 'rent', amount: 7000, date: '2026-10-01T00:00:00Z' },
  ];
  mockApi({ '/expenses': options => {
    if (options.method !== 'POST') return expenses;
    const body = JSON.parse(options.body);
    expect(body).toMatchObject({ title: 'Hall light', category: 'electricity', amount: 90.5, date: '2026-12-02' });
    const expense = { _id: 'e3', ...body };
    expenses = [expense, ...expenses];
    return expense;
  } });
  render(<App />);
  await screen.findByText('Kitchen supplies');
  fireEvent.change(screen.getByLabelText('Expense month'), { target: { value: '2026-11' } });
  expect(screen.queryByText('Building rent')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Add expense' }));
  fireEvent.change(screen.getByLabelText('Expense title'), { target: { value: 'Hall light' } });
  fireEvent.change(screen.getByLabelText('Category', { exact: true }), { target: { value: 'electricity' } });
  fireEvent.change(screen.getByLabelText(/^Amount/), { target: { value: '90.50' } });
  fireEvent.change(screen.getByLabelText('Expense date'), { target: { value: '2026-12-02' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save expense' }));
  expect(await screen.findByText('Expense added.')).toBeInTheDocument();
  expect(await screen.findByText('Hall light')).toBeInTheDocument();
  expect(screen.getByLabelText('Expense month')).toHaveValue('2026-12');
  expect(screen.getByRole('progressbar', { name: 'Electricity' })).toHaveAttribute('value', '90.5');
});

test('Settings shows branch login links and keeps staff and account actions in separate sections', async () => {
  setToken('admin');
  window.history.replaceState({}, '', '/settings');
  let person = { _id: 'staff1', name: 'Reception', phone: '9876543211', role: 'staff', branchIds: ['b1'] };
  mockApi({
    '/admin': () => [person],
    '/admin/staff1': options => (person = { ...person, ...JSON.parse(options.body) }),
  });
  render(<App />);
  expect(await screen.findByLabelText('Student login URL')).toHaveValue(window.location.origin + '/student?branch=main');
  fireEvent.click(screen.getByRole('button', { name: /Second Hostel/ }));
  expect(screen.getByRole('heading', { name: 'Second Hostel' })).toBeInTheDocument();
  expect(screen.getByLabelText('Student login URL')).toHaveValue(window.location.origin + '/student?branch=second');
  fireEvent.click(screen.getByRole('button', { name: 'Copy student login link' }));
  expect(await screen.findByText(/Student login link copied|Select the link above/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Staff access' }));
  await screen.findByText('Reception');
  fireEvent.click(screen.getByRole('button', { name: 'Manage access' }));
  fireEvent.change(screen.getByLabelText('Role'), { target: { value: 'manager' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save access' }));
  expect(await screen.findByText('Staff access updated.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Account security' }));
  expect(screen.getByLabelText('Current password')).toBeInTheDocument();
  expect(screen.getByLabelText('New password')).toBeInTheDocument();
});
