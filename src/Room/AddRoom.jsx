import  { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiCheck } from 'react-icons/fi';
import useCollection from '../hooks/useCollection';
import { api } from '../services/api';
import { Heading, Field, Notice, State } from '../components/UI';
const initial = {
  roomNo: '',
  floor: '',
  beds: '',
  sharing: '',
  amount: '',
  status: 'available',
  facilities: ''
};
export default function RoomForm() {
  const {
    id
  } = useParams();
  const navigate = useNavigate();
  const result = useCollection('/rooms');
  const [form, setForm] = useState(initial),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState({
      message: '',
      success: false
    });
  const room = result.data.find(r => String(r._id) === id);
  useEffect(() => {
    if (id && room) setForm({
      ...initial,
      ...room,
      facilities: Array.isArray(room.facilities) ? room.facilities.join(', ') : ''
    });
  }, [id, room]);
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
    if (Number(form.sharing) > Number(form.beds)) {
      setNotice({
        message: 'Sharing cannot exceed the total number of beds.'
      });
      return;
    }
    setBusy(true);
    try {
      const body = {
        roomNo: Number(form.roomNo),
        floor: Number(form.floor),
        beds: Number(form.beds),
        sharing: Number(form.sharing),
        amount: Number(form.amount),
        facilities: form.facilities.split(',').map(f => f.trim()).filter(Boolean)
      };
      await api(id ? '/rooms/' + encodeURIComponent(id) : '/rooms', {
        method: id ? 'PATCH' : 'POST',
        body
      });
      if (id) {
        navigate('/getrooms');
      } else {
        setForm(initial);
        setNotice({
          message: 'Room added successfully. Your new space is ready.',
          success: true
        });
      }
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
  <Link className="back-link" to="/getrooms"><FiArrowLeft />Back to rooms</Link>
  <Heading title={id ? 'A fresh look for this room.' : 'Make room for more.'} description={id ? 'Update room information, availability, and facilities.' : 'Add a space and keep every detail in place.'} />
  {id && (result.loading || result.error || !room) ? <State loading={result.loading} error={result.error || 'This room could not be found.'} retry={result.reload} /> : <div className="form-layout">
    <section className="panel form-panel">
      <Notice {...notice} />
      <form onSubmit={submit}>
        <div className="form-section-title">
          <span>01</span>
          <div>
            <h2>Room details</h2>
            <p>The essentials for your space.</p>
          </div>
        </div>
        <div className="form-grid">
          {[['roomNo', 'Room number', 1], ['floor', 'Floor', 0], ['beds', 'Total beds', 1], ['sharing', 'Sharing capacity', 1], ['amount', 'Rent amount (₹)', 0]].map(([name, label, min]) => <Field key={name} label={label} name={name} type="number" min={min} max={name === 'amount' ? 10000000 : 9999} step={name === 'amount' ? '0.01' : '1'} value={form[name]} onChange={change} required />)}
          <p className="muted">Availability is calculated from active bed assignments.</p>
          <div className="span-two">
            <Field label="Facilities" name="facilities" value={form.facilities} onChange={change} maxLength={500} placeholder="Wi-Fi, attached bathroom, wardrobe" />
            <small className="muted">Separate each facility with a comma.</small>
          </div>
        </div>
        <div className="form-actions">
          <Link className="button secondary" to="/getrooms">Cancel</Link>
          <button className="button" disabled={busy}>
            <FiCheck />
            {busy ? 'Saving…' : id ? 'Save changes' : 'Create room'}
          </button>
        </div>
      </form>
    </section>
    <aside className="form-aside">
      <span className="note-icon">✦</span>
      <h2>A space for everyone.</h2>
      <p>Accurate room details make student allocation easier and keep your availability up to date.</p>
      <hr />
      <h3>A few helpful details</h3>
      <p>Use floor 0 for the ground floor. Keep sharing capacity within the total bed count.</p>
      <p>Required fields help keep your records complete.</p>
    </aside>
  </div>}
  </>;
}
