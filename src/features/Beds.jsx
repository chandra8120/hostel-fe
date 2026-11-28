import { Link } from 'react-router-dom';
import useCollection from '../hooks/useCollection';
import useAuth from '../hooks/useAuth';
import { Heading, State } from '../components/UI';
export default function Beds() {
  const result = useCollection('/rooms/beds'), { canManage } = useAuth();
  return <><Heading title="Beds" description="Live bed assignments across this branch. Vacated beds are available for allocation." /><State {...result} retry={result.reload} empty={!result.data.length}><div className="room-grid">{result.data.map(room => <section className="room-card" key={room._id}><h2>Room {room.roomNo}</h2><p>Floor {room.floor} · {room.allocation.filter(b => !b.student).length} available</p><div className="bed-grid">{room.allocation.map(bed => <div className={'bed ' + (bed.student ? 'taken' : '')} key={bed.bedNo}><strong>Bed {bed.bedNo}</strong>{bed.student ? canManage ? <Link to={'/students/' + bed.student._id}>{bed.student.name}</Link> : <span>{bed.student.name}</span> : <span>Available</span>}</div>)}</div></section>)}</div></State></>;
}
