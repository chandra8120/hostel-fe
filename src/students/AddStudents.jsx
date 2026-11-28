import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowLeft, FiCheck } from 'react-icons/fi';
import useCollection from '../hooks/useCollection';
import { api } from '../services/api';
import { Heading, Field, Notice, State } from '../components/UI';
const initial = {
  name: '',
  phone: '',
  address: '',
  adharCard: '',
  photo: '',
  payType: 'online',
  totalAmount: '',
  dueAmount: '',
  deposit: '0',
  email: '',
  dateOfJoining: '',
  roomId: '',
  vacate: false
};
export default function AddStudent() {
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const rooms = useCollection('/rooms');
  const [form, setForm] = useState(initial),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState({
      message: '',
      success: false
    });
  function change(e) {
    setForm(v => ({
      ...v,
      [e.target.name]: e.target.value
    }));
  }
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setNotice({
      message: '',
      success: false
    });
    if (Number(form.dueAmount) > Number(form.totalAmount)) {
      setNotice({
        message: 'Due amount cannot exceed the total fee.'
      });
      return;
    }
    if (form.photo) {
      try {
        if (new URL(form.photo).protocol !== 'https:') throw new Error();
      } catch {
        setNotice({
          message: 'Use a valid HTTPS photo URL.'
        });
        return;
      }
    }
    setBusy(true);
    try {
      const result = await api('/students', {
        method: 'POST',
        body: {
          ...form,
          name: form.name.trim(),
          address: form.address.trim(),
          phone: form.phone.trim(),
          totalAmount: Number(form.totalAmount),
          dueAmount: Number(form.dueAmount),
          deposit: Number(form.deposit)
        }
      });
      setTemporaryPassword(result.temporaryPassword || '');
      rooms.reload();
      setForm(initial);
      setNotice({
        message: 'Student registered successfully. Welcome to the community!',
        success: true
      });
    } catch (error) {
      setNotice({
        message: error.message,
        success: false
      });
    } finally {
      setBusy(false);
    }
  }
  return <>
  <Link className="back-link" to="/students"><FiArrowLeft />Back to students</Link>
  <Heading title="A new face. A new beginning." description="Welcome a student with their details, room, and payment information." />
  <div className="form-layout">
    <section className="panel form-panel">
      <Notice {...notice} />
      {temporaryPassword && <section className="notice"><strong>Temporary portal password</strong><p><code>{temporaryPassword}</code></p><p>For the first sign-in, use the registered phone number as both the login number and temporary password. The student must set a new password within 48 hours.</p><button className="button secondary" type="button" onClick={() => setTemporaryPassword('')}>Hide password</button></section>}
      <form onSubmit={submit}>
        <div className="form-section-title">
          <span>01</span>
          <div>
            <h2>Personal information</h2>
            <p>Let's start with the essentials.</p>
          </div>
        </div>
        <div className="form-grid">
          <Field label="Full name" name="name" autoComplete="name" maxLength={100} value={form.name} onChange={change} placeholder="Student's full name" required pattern=".*\S.*" />
          <Field label="Phone number" name="phone" type="tel" autoComplete="tel" pattern="[0-9]{10}" maxLength={10} value={form.phone} onChange={change} placeholder="10-digit mobile number" required />
          <Field label="Aadhaar number" name="adharCard" inputMode="numeric" autoComplete="off" pattern="[0-9]{12}" maxLength={12} value={form.adharCard} onChange={change} placeholder="12-digit identity number" required />
          <Field label="Photo URL" name="photo" type="url" maxLength={2048} value={form.photo} onChange={change} placeholder="https://…" />
          <div className="span-two"><Field label="Permanent address"><textarea name="address" autoComplete="street-address" maxLength={500} value={form.address} onChange={change} rows={3} required /></Field></div>
        </div>
        <div className="form-section-title">
          <span>02</span>
          <div>
            <h2>Stay & room assignment</h2>
            <p>A place to make their own.</p>
          </div>
        </div>
        <State loading={rooms.loading} error={rooms.error} retry={rooms.reload}>
          <div className="form-grid">
            <Field label="Room"><select name="roomId" value={form.roomId} onChange={change} required>
                <option value="">Select an available room</option>
                {rooms.data.filter(r => r.status === 'available').map(r => <option key={r._id} value={r._id}>Room {r.roomNo} · Floor {r.floor} · {r.sharing}-sharing</option>)}
              </select></Field>
            <Field label="Date of joining" name="dateOfJoining" type="date" value={form.dateOfJoining} onChange={change} required />
          </div>
          {!rooms.data.some(r => r.status === 'available') && <p className="notice">No available rooms. <Link to="/rooms">Add a room</Link> before registering a student.</p>}
        </State>
        <div className="form-section-title">
          <span>03</span>
          <div>
            <h2>Payment details</h2>
            <p>Clear records from day one.</p>
          </div>
        </div>
        <div className="form-grid">
          <Field label="Total fee (₹)" name="totalAmount" type="number" min="0" max="10000000" step="0.01" value={form.totalAmount} onChange={change} required />
          <Field label="Due amount (₹)" name="dueAmount" type="number" min="0" max={form.totalAmount || 10000000} step="0.01" value={form.dueAmount} onChange={change} required />
          <Field label="Security deposit (₹)" name="deposit" type="number" min="0" step="0.01" value={form.deposit} onChange={change} required />
          <Field label="Email" name="email" type="email" value={form.email} onChange={change} />
          <Field label="Payment method"><select name="payType" value={form.payType} onChange={change}>
              <option value="online">Online</option>
              <option value="cash">Cash</option>
            </select></Field>
        </div>
        <p className="muted">Total fee is the one-time admission/opening charge. Monthly rent is billed separately from the assigned room. The security deposit is tracked for checkout calculations; this form does not record a deposit cash receipt.</p>
        <div className="form-actions">
          <Link className="button secondary" to="/students">Cancel</Link>
          <button className="button" disabled={busy || rooms.loading || !!rooms.error || !rooms.data.some(r => r.status === 'available')}>
            <FiCheck />
            {busy ? 'Registering…' : 'Register student'}
          </button>
        </div>
      </form>
    </section>
    <aside className="form-aside">
      <span className="note-icon">✦</span>
      <h2>Make the welcome count.</h2>
      <p>A complete profile makes the rest of their stay a little easier to manage.</p>
      <hr />
      <h3>Handle details with care</h3>
      <p>Identity numbers are masked in the student directory. Only collect information your hostel needs.</p>
      <p>Confirm the room and payment details before registering.</p>
    </aside>
  </div>
  </>;
}
