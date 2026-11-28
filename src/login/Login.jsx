import { phoneInput } from './phoneInput';
import  { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { FiHome, FiArrowRight, FiEye, FiEyeOff, FiShield } from 'react-icons/fi';
import useAuth from '../hooks/useAuth';
import { Field, Notice } from '../components/UI';
export default function Login() {
  const { isAuthenticated, signIn } = useAuth();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [show, setShow] = useState(false);
  const navigate = useNavigate(),
    location = useLocation();
  const requestedPath = location.state?.from;
  const destination = typeof requestedPath === 'string' && requestedPath.startsWith('/') && !requestedPath.startsWith('//') && requestedPath !== '/login' ? requestedPath : '/';
  if (isAuthenticated) return <Navigate to={destination} replace />;
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    const values = new FormData(event.currentTarget);
    try {
      await signIn({
        phone: values.get('phone').trim(),
        password: values.get('password'),
      });
      const from = location.state?.from;
      navigate(typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') && from !== '/login' ? from : '/', {
        replace: true
      });
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return <main id="main-content" className="login-layout">
  <section className="login-story">
    <div className="brand"><span className="brand-mark"><FiHome /></span>hostel.</div>
    <div>
      <div className="eyebrow">A BETTER EVERYDAY</div>
      <h1>Happy residents.<br />Organized spaces.<br /><em>Peace of mind.</em></h1>
      <p>Your entire hostel, thoughtfully brought together.<br />Less admin. More time for what matters.</p>
      <div className="building-art" aria-hidden="true">{Array.from({
            length: 12
          }, (_, i) => <span key={i} />)}</div>
    </div>
    <small>People first. Everything else, in place.</small>
  </section>
  <section className="login-panel">
    <div className="login-card">
      <span className="welcome-icon"><FiHome /></span>
      <div className="eyebrow">WELCOME BACK</div>
      <h1>Make yourself at home.</h1>
      <p>Sign in to your hostel workspace.</p>
      <Notice message={error} />
      {location.state?.registeredPhone && <Notice success message="Hostel registered. Sign in with your owner account." />}
      <form onSubmit={submit}>
        <Field label="Phone number" name="phone" {...phoneInput} autoComplete="username" defaultValue={location.state?.registeredPhone || ''} placeholder="Enter your phone number" required />
        <Field label="Password"><div className="password-field">
            <input aria-label="Password" name="password" type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" maxLength={256} required />
            <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>{show ? <FiEyeOff /> : <FiEye />}</button>
          </div></Field>
        <button className="button full" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in to workspace'}
          <FiArrowRight />
        </button>
      </form>
      <p className="secure-note"><FiShield />Administrator access only</p>
      <div className="login-links"><Link to="/register">Register your hostel</Link><Link to="/student">Student portal →</Link></div>
    </div>
    <small className="login-help">Need access? Contact your hostel administrator.</small>
  </section>
  </main>;
}
