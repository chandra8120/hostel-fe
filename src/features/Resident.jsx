import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../services/api';
import useCollection from '../hooks/useCollection';
import { Heading, State, money } from '../components/UI';
import { Form } from './shared';
export default function Resident() {
  const [temporaryPassword, setTemporaryPassword] = useState(null);
  const { id } = useParams(), rooms = useCollection('/rooms');
  const [record, setRecord] = useState(null), [error, setError] = useState(''), [version, setVersion] = useState(0), [summary, setSummary] = useState(null);
  useEffect(() => { const controller = new AbortController(); setRecord(null); setError(''); api('/students/' + id, { signal: controller.signal }).then(value => { if (!controller.signal.aborted) setRecord(value); }).catch(e => { if (!controller.signal.aborted) setError(e.message); }); return () => controller.abort(); }, [id, version]);
  const reload = () => setVersion(v => v + 1);
  async function action(suffix, body) { const result = await api(`/students/${id}/${suffix}`, { method: 'POST', body }); if (suffix === 'checkout') setSummary(result.summary); reload(); return result; }
  return <><Link className="text-link" to="/students">← Students</Link><Heading title={record?.name || 'Student'} description="Manage personal details, room transfers and checkout." /><State loading={!record && !error} error={error} retry={reload}>{record && <>
    <div className="stats-grid">{[['Admission fee', record.totalAmount], ['Admission paid', record.paidAmount], ['Admission due', record.dueAmount], ['Security deposit', record.deposit]].map(([label, value]) => <article className="stat-card" key={label}><span>{label}</span><strong>{money(value)}</strong></article>)}</div>
    {record.vacateDate ? <section className="panel form-panel"><h2>Checked out</h2><p>{new Date(record.vacateDate).toLocaleDateString('en-IN')}</p><p>Settlement quote: refund {money(record.checkout?.refund)}, payable {money(record.checkout?.payable)}. Cash transfer is not recorded by checkout.</p></section> : <div className="feature-stack">
      <h2>Profile & room transfer</h2><Form key={'edit' + version} initial={record} fields={[{ name: 'name', label: 'Name' }, { name: 'phone', label: 'Phone', type: 'tel' }, { name: 'email', label: 'Email', type: 'email', optional: true }, { name: 'address', label: 'Address', type: 'textarea' }, { name: 'adharCard', label: 'Aadhaar number', maxLength: 12 }, { name: 'roomId', label: 'Room', options: rooms.data.map(r => ({ value: r._id, label: 'Room ' + r.roomNo })) }, { name: 'bedNo', label: 'Bed (leave blank to auto-assign)', type: 'number', step: 1, min: 1, optional: true }]} onSubmit={async body => { const result = await api('/students/' + id, { method: 'PATCH', body }); reload(); return result; }} />
      <h2>Student portal access</h2><p>Issue a temporary password and share it privately with the student. Issuing a new password ends their current sessions.</p><Form fields={[]} label="Issue temporary password" onSubmit={async () => { const result = await action('portal-invite'); setTemporaryPassword({ id, value: result.temporaryPassword }); return { message: 'Temporary password issued' }; }} />{temporaryPassword?.id === id && <section className="notice"><strong>Temporary portal password</strong><p><code>{temporaryPassword.value}</code></p><p>Expires in 48 hours.</p><button className="button secondary" type="button" onClick={() => setTemporaryPassword(null)}>Hide password</button></section>}
      <h2>Notice period</h2><p>{record.noticeDate ? 'Notice recorded. Expected checkout: ' + new Date(record.expectedVacateDate).toLocaleDateString('en-IN') : 'Record the intended checkout date.'}</p><Form fields={[{ name: 'expectedVacateDate', label: 'Expected checkout', type: 'date' }]} onSubmit={body => action('notice', body)} />
      <h2>Checkout & deposit calculation</h2><p>Checkout releases the bed. Outstanding admission and monthly fees are included in the settlement quote. No payment or refund is automatically recorded.</p><Form fields={[{ name: 'deductions', label: 'Additional deductions', type: 'number' }, { name: 'note', label: 'Note', type: 'textarea', optional: true }]} label="Confirm checkout" onSubmit={body => { if (!window.confirm('Check out this student and release the bed?')) return { message: 'Checkout cancelled' }; return action('checkout', body); }} />
    </div>}
    {summary && <section className="notice success">Refund: {money(summary.refund)} · Amount payable: {money(summary.payable)}</section>}
  </>}</State></>;
}
