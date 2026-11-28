import { useState } from 'react';
import { Link } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import useResource from '../hooks/useResource';
import { api } from '../services/api';
import { Heading, State, Notice, money } from '../components/UI';
import Reports from './Reports';
import Expenses from './Expenses';
import { Fees, Payments } from './Billing';
import { Table, Action } from './shared';
export { Receipt } from './Billing';
function Dashboard() {
  const { canManage } = useAuth();
  const [period, setPeriod] = useState(() => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`; });
  const [year, month] = period.split('-');
  const result = useResource(canManage ? `/reports?month=${month}&year=${year}` : '/health');
  const data = result.data;
  return <><Heading title="Overview" description="Your branch, clearly organized. Collections reflect recorded payments; net cash flow excludes unrecorded refunds and deposit receipts." action={canManage && <Link className="button" to="/add-student">Add student</Link>} />
    {canManage && <div className="toolbar standalone"><label>Reporting month <input aria-label="Reporting month" type="month" value={period} onChange={e => { if (e.target.value) setPeriod(e.target.value); }} /></label></div>}
    <State {...result} retry={result.reload}>{data && canManage ? <><div className="stats-grid">{[['Active students', data.activeStudents], ['Vacant beds', data.vacantBeds], ['Outstanding dues', money(data.outstanding)], ['Monthly collections', money(data.collections)], ['Monthly expenses', money(data.expenses)], ['Net cash flow', money(data.netCashFlow)], ['Deposit liability', money(data.depositLiability)], ['Open complaints', data.openComplaints]].map(([label, value]) => <article className="stat-card" key={label}><span>{label}</span><strong>{value}</strong></article>)}</div><section className="panel form-panel"><h2>Occupancy · {data.occupancy}%</h2><progress aria-label="Bed occupancy" max="100" value={data.occupancy} /><p>{data.occupiedBeds} / {data.beds} beds occupied across {data.rooms} rooms.</p><Link className="text-link" to="/beds">View bed map →</Link></section></> : <section className="panel form-panel"><h2>Welcome to your workspace</h2><p>Manage complaints, visitors, leaves and student records using the navigation.</p></section>}</State>
  </>;
}
function Reminders() {
  const result = useResource('/reminders'), [message, setMessage] = useState('');
  async function run(action) { const data = await api('/reminders/' + action, { method: 'POST', body: {} }); setMessage(action === 'queue' ? `Queued ${data.queued}, skipped ${data.skipped} without email/balance.` : data.configured ? `Sent ${data.sent}, failed ${data.failed}.` : 'SMTP is not configured. Messages remain queued.'); result.reload(); }
  return <><Heading title="Reminders" description="Email fee reminders with an inspectable delivery outbox. WhatsApp and SMS require a separate provider integration." /><Notice message={message} success /><State {...result} retry={result.reload}>{result.data && <><p className="notice">Email delivery: {result.data.configured ? 'Configured' : 'Not configured — set SMTP environment variables'}</p><div className="toolbar standalone"><Action path="/reminders/queue" body={{}} onDone={() => { setMessage('Outstanding fees queued where student email is available.'); result.reload(); }}>Queue fee reminders</Action><button className="button" disabled={!result.data.configured} onClick={() => run('send').catch(e => setMessage(e.message))}>Send queued emails</button></div><Table rows={result.data.records} columns={[{ key: 'email', label: 'Email' }, { key: 'message', label: 'Message' }, { key: 'status', label: 'Status' }, { key: 'error', label: 'Delivery details' }]} /></>}</State></>;
}
export default function Finance({ mode }) {
  return mode === 'reports' ? <Reports /> : mode === 'dashboard' ? <Dashboard /> : mode === 'fees' ? <Fees /> : mode === 'payments' ? <Payments /> : mode === 'expenses' ? <Expenses /> : <Reminders />;
}
