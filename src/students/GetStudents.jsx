import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiPlus } from 'react-icons/fi';
import useCollection from '../hooks/useCollection';
import { Heading, Search, State, Badge, money } from '../components/UI';
export default function Students() {
  const result = useCollection('/students');
  const [query, setQuery] = useState(''),
    [status, setStatus] = useState('all'),
    [page, setPage] = useState(1);
  const filtered = useMemo(() => result.data.filter(s => (status === 'all' || (status === 'active' ? !s.vacate : s.vacate)) && [s.name, s.phone, s.roomId?.roomNo].some(v => String(v ?? '').toLowerCase().includes(query.toLowerCase()))), [result.data, query, status]);
  const pages = Math.max(1, Math.ceil(filtered.length / 10));
  const current = Math.min(page, pages);
  return <>
  <Heading title="Your people. One place." description="Keep student details, room assignments, and dues organized." action={<Link className="button" to="/add-student"><FiPlus />Add student</Link>} />
  <section className="panel">
    <div className="toolbar">
      <Search value={query} onChange={v => {
          setQuery(v);
          setPage(1);
        }} placeholder="Search name, phone, or room…" />
      <select aria-label="Student status" value={status} onChange={e => {
          setStatus(e.target.value);
          setPage(1);
        }}>
        <option value="all">All students</option>
        <option value="active">Active students</option>
        <option value="vacated">Vacated students</option>
      </select>
      <span className="muted">{filtered.length} students</span>
    </div>
    <State {...result} retry={result.reload} empty={!filtered.length}>
      <div className="table-wrap"><table>
          <thead><tr>
              <th>Student</th>
              <th>Room / floor</th>
              <th>Joined</th>
              <th>Total fee</th>
              <th>Due</th>
              <th>Status</th>
              <th>Identity</th>
            </tr></thead>
          <tbody>{filtered.slice((current - 1) * 10, current * 10).map(s => <tr key={s._id}>
              <td><div className="person">
                  <span className="avatar">{s.name?.charAt(0) || 'S'}</span>
                  <span>
                    <strong>{s.name}</strong>
                    <small>{s.phone}</small>
                  </span>
                </div></td>
              <td>
                {s.roomId?.roomNo ?? '—'}
                <small>Floor {s.roomId?.floor ?? '—'}</small>
              </td>
              <td>{s.dateOfJoining && !isNaN(new Date(s.dateOfJoining)) ? new Date(s.dateOfJoining).toLocaleDateString('en-IN') : '—'}</td>
              <td>{money(s.totalAmount)}</td>
              <td className={Number(s.dueAmount) > 0 ? 'due-text' : ''}>{money(s.dueAmount)}</td>
              <td><Badge positive={!s.vacate}>{s.vacate ? 'Vacated' : 'Active'}</Badge></td>
              <td><span title="Identity number masked for privacy">•••• •••• {String(s.adharCard || '').slice(-4)}</span></td>
            </tr>)}</tbody>
        </table></div>
      <div className="pagination">
        <span>Page {current} of {pages}</span>
        <div>
          <button className="button secondary" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
          <button className="button secondary" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button>
        </div>
      </div>
    </State>
  </section>
  </>;
}
