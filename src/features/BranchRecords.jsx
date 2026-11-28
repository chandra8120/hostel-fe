import { useState } from 'react';
import { FiBell, FiCalendar, FiClock, FiMessageSquare, FiPlus, FiUsers } from 'react-icons/fi';
import useAuth from '../hooks/useAuth';
import useCollection from '../hooks/useCollection';
import { api } from '../services/api';
import { Heading, Notice, State } from '../components/UI';
import { Action, Form, Table, displayDate, personOptions } from './shared';

const complaintStatuses = [['open', 'Open'], ['in-progress', 'In progress'], ['resolved', 'Resolved']];
const resident = { name: 'studentId', label: 'Student' };
const studentColumn = { key: 'student', label: 'Student', value: row => row.studentId?.name };
const dateColumn = (key, label) => ({ key, label, value: row => displayDate(row[key]) });
const configurations = {
  complaints: {
    title: 'Complaints', list: 'Complaint log', create: 'Log complaint', submit: 'Save complaint', icon: FiMessageSquare,
    description: 'Review maintenance requests and track them through resolution.',
    statuses: complaintStatuses, getStatus: row => row.status, student: true,
    fields: [resident, { name: 'title', label: 'Title', maxLength: 150 },
      { name: 'category', label: 'Category', options: ['water', 'wifi', 'cleaning', 'electrical', 'other'] },
      { name: 'description', label: 'Description', type: 'textarea', maxLength: 2000 }],
    columns: [{ key: 'title', label: 'Complaint' }, studentColumn, { key: 'category', label: 'Category' },
      { key: 'description', label: 'Details' }, { key: 'resolution', label: 'Resolution' }],
  },
  notices: {
    title: 'Notices', list: 'Announcement board', create: 'Publish notice', submit: 'Publish to students', icon: FiBell, manager: true,
    description: 'Send announcements to students in the selected branch.',
    statuses: [['active', 'Active'], ['expired', 'Expired']],
    getStatus: (row, now) => row.expiresAt && Date.parse(row.expiresAt) <= now ? 'expired' : 'active',
    fields: [{ name: 'title', label: 'Title', maxLength: 150 },
      { name: 'message', label: 'Message', type: 'textarea', maxLength: 3000 },
      { name: 'expiresAt', label: 'Expires at (optional)', type: 'datetime-local', optional: true }],
  },
  visitors: {
    title: 'Visitors', list: 'Visitor log', create: 'Check in visitor', submit: 'Save check-in', icon: FiUsers,
    description: 'See who is currently on site and review visitor history.',
    statuses: [['checked-in', 'Checked in'], ['checked-out', 'Checked out']],
    getStatus: row => row.checkedOutAt ? 'checked-out' : 'checked-in', student: true,
    fields: [resident, { name: 'name', label: 'Visitor name', maxLength: 100 },
      { name: 'phone', label: 'Phone', type: 'tel', maxLength: 20 }, { name: 'purpose', label: 'Purpose' }],
    columns: [{ key: 'name', label: 'Visitor' }, studentColumn, { key: 'phone', label: 'Phone' },
      { key: 'purpose', label: 'Purpose' }, dateColumn('checkedInAt', 'Checked in at'), dateColumn('checkedOutAt', 'Checked out at')],
  },
  leaves: {
    title: 'Leave', list: 'Leave requests', create: 'Record leave', submit: 'Save leave', icon: FiCalendar,
    description: 'Review student leave requests and track expected and actual returns.',
    statuses: [['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['returned', 'Returned']],
    getStatus: row => row.status, student: true,
    fields: [resident, { name: 'reason', label: 'Reason', type: 'textarea', maxLength: 1000 },
      { name: 'from', label: 'Departure', type: 'datetime-local' }, { name: 'until', label: 'Expected return', type: 'datetime-local' }],
    columns: [studentColumn, { key: 'reason', label: 'Reason' }, dateColumn('from', 'Departure'),
      dateColumn('until', 'Expected return'), dateColumn('returnedAt', 'Returned at')],
  },
};

function StatusBadge({ status, label }) {
  return <span className={'branch-status branch-status-' + status}>{label || status}</span>;
}

function StudentForm({ fields, ...props }) {
  const students = useCollection('/students');
  const active = personOptions(students.data);
  return <State {...students} retry={students.reload}>
    {active.length ? <Form fields={fields.map(field => field === resident ? { ...field, options: active } : field)} {...props} />
      : <p>Add an active student before creating this record.</p>}
  </State>;
}

function NoticeBoard({ rows, statusOf, actions }) {
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(12);
  const keyword = query.trim().toLowerCase();
  const matches = rows.filter(row => (row.title + ' ' + row.message).toLowerCase().includes(keyword));
  return <>
    <label className="field branch-notice-search">
      Search notices
      <input type="search" value={query} onChange={event => { setQuery(event.target.value); setLimit(12); }} />
    </label>
    {matches.length ? <div className="branch-notice-grid">
      {matches.slice(0, limit).map(notice => {
        const status = statusOf(notice);
        return <article className="panel branch-notice-card" key={notice._id}>
          <header><h3>{notice.title}</h3><StatusBadge status={status} label={status === 'active' ? 'Active' : 'Expired'} /></header>
          <p>{notice.message}</p>
          <footer>
            <div><span><FiClock aria-hidden="true" /> Published {displayDate(notice.createdAt)}</span>
              <span>{notice.expiresAt ? 'Expires ' + displayDate(notice.expiresAt) : 'No expiry'}</span></div>
            {actions?.(notice)}
          </footer>
        </article>;
      })}
    </div> : <section className="panel branch-record-form">No notices match the current filters.</section>}
    {matches.length > limit && <button type="button" className="button secondary" onClick={() => setLimit(value => value + 12)}>Show more notices</button>}
  </>;
}

function Admissions() {
  const result = useCollection('/admissions');
  return <>
    <Heading title="Admissions" description="Follow up public hostel enquiries. Accepted enquiries still require student registration and bed allocation." />
    <State {...result} retry={result.reload}>
      <Table rows={result.data} columns={['name', 'phone', 'email', 'message', 'status'].map(key => ({ key, label: key[0].toUpperCase() + key.slice(1) }))}
        actions={row => ['contacted', 'accepted', 'closed'].filter(status => status !== row.status).map(status =>
          <Action key={status} path={'/admissions/' + row._id} method="PATCH" body={{ status }} onDone={result.reload}>{status}</Action>)} />
    </State>
  </>;
}

function Records({ mode }) {
  const config = configurations[mode];
  const result = useCollection('/' + mode);
  const { canManage } = useAuth();
  const [filter, setFilter] = useState('');
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState('');
  const now = Date.now();
  const statusOf = row => config.getStatus(row, now);
  const statusLabel = status => config.statuses.find(([key]) => key === status)?.[1];
  const counts = new Map();
  for (const row of result.data) {
    const status = statusOf(row);
    counts.set(status, (counts.get(status) || 0) + 1);
  }
  const rows = result.data.filter(row => !filter || statusOf(row) === filter);
  const canCreate = !config.manager || canManage;
  const CreateForm = config.student ? StudentForm : Form;
  const Icon = config.icon;

  function actions(row) {
    if (mode === 'complaints') return <button className="button secondary compact" type="button" onClick={() => {
      setCreating(false); setSelected(row);
    }}>Update complaint</button>;
    if (mode === 'notices') return canManage && <Action path={'/notices/' + row._id} method="DELETE" onDone={result.reload} confirm="Remove this announcement?">Remove</Action>;
    if (mode === 'visitors') return !row.checkedOutAt && <Action path={`/visitors/${row._id}/checkout`} body={{}} onDone={result.reload}>Check out</Action>;
    const transitions = row.status === 'pending' ? [['approved', 'Approve'], ['rejected', 'Reject']]
      : row.status === 'approved' ? [['returned', 'Mark returned']] : [];
    return transitions.map(([status, label]) => <Action key={status} path={`/leaves/${row._id}`}
      method="PATCH" body={{ status }} onDone={result.reload}>{label}</Action>);
  }

  async function create(body) {
    for (const field of config.fields) {
      if (field.type === 'datetime-local' && body[field.name]) {
        body[field.name] = new Date(body[field.name]).toISOString();
      }
    }
    await api('/' + mode, { method: 'POST', body });
    setCreating(false);
    setFilter('');
    setMessage({ complaints: 'Complaint logged.', notices: 'Notice published.', visitors: 'Visitor checked in.', leaves: 'Leave recorded.' }[mode]);
    result.reload();
  }

  return <div className="branch-records-page">
    <Heading title={config.title} description={config.description}
      action={canCreate && <button className="button" type="button" aria-expanded={creating} onClick={() => {
        setSelected(null); setMessage(''); setCreating(open => !open);
      }}><FiPlus aria-hidden="true" /> {config.create}</button>} />
    <Notice message={message} success />
    {creating && canCreate && <section className="panel branch-record-form" aria-labelledby="create-branch-record">
      <h2 id="create-branch-record">{config.create}</h2>
      {mode === 'notices' && <p>Students in this branch can see the announcement immediately.</p>}
      <CreateForm fields={config.fields} label={config.submit} onSubmit={create} />
    </section>}
    {selected && <section className="panel branch-record-form" aria-labelledby="edit-complaint" ref={element => element?.scrollIntoView?.({ block: 'nearest' })}>
      <div className="branch-record-heading"><h2 id="edit-complaint">Update complaint</h2>
        <button className="button secondary compact" type="button" onClick={() => setSelected(null)}>Cancel</button></div>
      <h3>{selected.title}</h3>
      <p>{selected.description}</p>
      <Form key={selected._id} initial={selected} fields={[
        { name: 'status', label: 'Status', options: complaintStatuses.map(([value, label]) => ({ value, label })) },
        { name: 'resolution', label: 'Resolution', type: 'textarea', optional: true, maxLength: 1000 },
      ]} label="Save update" onSubmit={async body => {
        await api('/complaints/' + selected._id, { method: 'PATCH', body });
        setSelected(null);
        setMessage('Complaint updated.');
        result.reload();
      }} />
    </section>}
    <State {...result} retry={result.reload}>
      <div className="branch-record-filters" role="group" aria-label={'Filter ' + config.title.toLowerCase()}>
        {[[ '', 'All', result.data.length], ...config.statuses.map(([key, label]) => [key, label, counts.get(key) || 0])].map(([key, label, count]) =>
          <button type="button" key={key} aria-label={label + ' (' + count + ')'} aria-pressed={filter === key} onClick={() => setFilter(key)}>
            <span>{label}</span><strong>{count}</strong>
          </button>)}
      </div>
      <section className="branch-record-list" aria-labelledby="branch-record-list">
        <h2 id="branch-record-list"><Icon aria-hidden="true" /> {config.list}</h2>
        {mode === 'notices' ? <NoticeBoard key={filter} rows={rows} statusOf={statusOf} actions={canManage ? actions : undefined} />
          : <Table rows={rows} columns={[...config.columns, {
            key: 'status', label: 'Status', value: row => statusLabel(statusOf(row)),
            render: row => <StatusBadge status={statusOf(row)} label={statusLabel(statusOf(row))} />,
          }]} actions={actions} />}
      </section>
    </State>
  </div>;
}

export default function BranchRecords({ mode }) {
  return mode === 'admissions' ? <Admissions /> : <Records mode={mode} />;
}
