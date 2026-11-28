import useAuth from '../hooks/useAuth';
import { Heading } from '../components/UI';
import { Form } from './shared';
import { api } from '../services/api';
export default function Account() {
  const auth = useAuth();
  return <><Heading title="Your account" description={`${auth.user.name} · ${auth.user.role}. Changing your password signs out all existing sessions.`} /><Form fields={[{ name: 'currentPassword', label: 'Current password', type: 'password' }, { name: 'password', label: 'New password (10+ characters)', type: 'password' }]} onSubmit={async body => { await api('/admin/password', { method: 'POST', body }); auth.signOut(); }} /></>;
}
