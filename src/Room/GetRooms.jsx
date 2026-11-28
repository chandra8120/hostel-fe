import RoomCard from '../components/RoomCard';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiPlus } from 'react-icons/fi';
import useCollection from '../hooks/useCollection';
import { Heading, Search, State } from '../components/UI';
import useAuth from '../hooks/useAuth';
export default function Rooms() {
  const result = useCollection('/rooms');
  const { canManage } = useAuth();
  const [query, setQuery] = useState(''),
    [status, setStatus] = useState('all');
  const filtered = useMemo(() => result.data.filter(r => (status === 'all' || r.status === status) && String(r.roomNo).toLowerCase().includes(query.toLowerCase())), [result.data, query, status]);
  return <>
  <Heading title="Spaces that feel like home." description="Manage rooms, facilities, and rental details in one place." action={canManage && <Link className="button" to="/rooms"><FiPlus />Add room</Link>} />
  <div className="toolbar standalone">
    <Search value={query} onChange={setQuery} placeholder="Search room number…" />
    <select aria-label="Room status" value={status} onChange={e => setStatus(e.target.value)}>
      <option value="all">All rooms</option>
      <option value="available">Available</option>
      <option value="occupied">Occupied</option>
    </select>
    <span className="muted">{filtered.length} rooms</span>
  </div>
  <State {...result} retry={result.reload} empty={!filtered.length}><div className="room-grid">{filtered.map(room => <RoomCard room={room} key={room._id} />)}</div></State>
  </>;
}
