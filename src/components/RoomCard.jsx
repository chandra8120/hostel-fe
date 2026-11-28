import { Link } from 'react-router-dom';
import { FiHome, FiEdit2 } from 'react-icons/fi';
import { Badge, money } from './UI';
import useAuth from '../hooks/useAuth';

export default function RoomCard({
  room
}) {
  const { canManage } = useAuth();
  return <article className="room-card">
  <div className="room-card-top">
    <span className="room-symbol"><FiHome /></span>
    <Badge positive={room.status === 'available'}>{room.status || 'Unknown'}</Badge>
  </div>
  <h2>Room {room.roomNo}</h2>
  <p>Floor {room.floor ?? '—'} · {room.sharing}-sharing</p>
  <div className="room-price">
    {money(room.amount)}
    <small> / rent</small>
  </div>
  <div className="room-meta">
    <span>{room.beds} beds</span>
    <span>{room.sharing} sharing</span>
  </div>
  <div className="facilities">{(Array.isArray(room.facilities) ? room.facilities : []).map((f, i) => <span key={i}>{f}</span>)}</div>
  {canManage && <Link className="room-edit" to={'/edit-room/' + encodeURIComponent(room._id)}><FiEdit2 />Edit room</Link>}
  </article>;
}
