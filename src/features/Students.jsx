import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import useCollection from '../hooks/useCollection';
import useAuth from '../hooks/useAuth';
import { Heading, State, money, Notice } from '../components/UI';
import { Table, downloadExport } from './shared';
export default function Students() {
  const result = useCollection('/students'), { canManage } = useAuth();
  const [status, setStatus] = useState('active'), [error, setError] = useState('');
  const rows = useMemo(() => result.data.filter(s => status === 'all' || (status === 'active' ? !s.vacateDate : Boolean(s.vacateDate))), [result.data, status]);
  return <><Heading title="Students" description="Admissions, assigned beds, notice periods and checkouts." action={canManage && <Link className="button" to="/add-student">Add student</Link>} /><Notice message={error} /><div className="toolbar standalone"><select aria-label="Student status" value={status} onChange={e => setStatus(e.target.value)}><option value="active">Active</option><option value="vacated">Vacated</option><option value="all">All students</option></select>{canManage && <button className="button secondary" onClick={() => downloadExport('students').catch(e => setError(e.message))}>Export CSV</button>}</div>
    <State {...result} retry={result.reload}><Table rows={rows} columns={[{ key: 'name', label: 'Name' }, { key: 'phone', label: 'Phone' }, { key: 'room', label: 'Room', value: s => s.roomId?.roomNo }, { key: 'bedNo', label: 'Bed' }, { key: 'dueAmount', label: 'Admission due', render: s => money(s.dueAmount) }, { key: 'status', label: 'Status', value: s => s.vacateDate ? 'Vacated' : s.noticeDate ? 'On notice' : 'Active' }]} actions={canManage ? s => <Link className="button secondary compact" to={'/students/' + s._id}>Manage</Link> : undefined} /></State></>;
}
