import { phoneInput } from './phoneInput';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import { Heading } from '../components/UI';
import { Form } from '../features/shared';
import { api } from '../services/api';

const passwordRequirements = 'Use at least 8 characters with an uppercase letter, a lowercase letter, a number, and a special symbol.';

const fields = [
  { name: 'name', label: 'Owner name', maxLength: 100 },
  { ...phoneInput, name: 'phone', label: 'Owner phone number' },
  { name: 'password', label: 'Password', type: 'password' },
  { name: 'confirmPassword', label: 'Confirm password', type: 'password' },
  { name: 'branchName', label: 'Hostel name (required)', maxLength: 100 },
  { name: 'address', label: 'Hostel address', type: 'textarea', maxLength: 500 },
  { ...phoneInput, name: 'branchPhone', label: 'Hostel contact phone (optional)', optional: true },
];

export default function RegisterHostel() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  if (isAuthenticated) return <Navigate to="/" replace />;

  async function register({ confirmPassword, ...body }) {
    const { password } = body;
    if (Array.from(password).length < 8 || !/[A-Z]/.test(password) ||
        !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[\p{P}\p{S}]/u.test(password)) {
      throw new Error(passwordRequirements);
    }
    if (new TextEncoder().encode(password).length > 72) throw new Error('Password must be at most 72 bytes.');
    if (password !== confirmPassword) throw new Error('Passwords must match.');
    body.branchName = body.branchName.trim();
    if (!body.branchName) throw new Error('Hostel name is required.');
    body.phone = body.phone.trim();
    if (body.branchPhone) body.branchPhone = body.branchPhone.trim();
    await api('/admin/signup', { method: 'POST', body, authToken: null });
    navigate('/login', { replace: true, state: { registeredPhone: body.phone } });
  }

  return <main className="portal-page">
    <Link className="text-link" to="/login">Back to admin sign in</Link>
    <Heading title="Register your hostel" description="Create your owner account and set up your first branch." />
    <Form fields={fields} label="Register hostel" onSubmit={register}>
      <p>{passwordRequirements}</p>
    </Form>
  </main>;
}
