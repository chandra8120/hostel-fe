import { useState } from 'react';
import useCollection from '../hooks/useCollection';
import { Heading, State } from '../components/UI';
import RoomCard from '../components/RoomCard';
export default function Occupancy() {
  const [status, setStatus] = useState('available');
  const result = useCollection('/rooms/status/' + status);
  return <>
  <Heading title="Find room for what's next." description="See which spaces are available and which are already home." />
  <div className="occupancy-intro">
    <div>
      <span className="eyebrow">ROOM AVAILABILITY</span>
      <h2>A little clarity. A lot more possibility.</h2>
      <p>Switch between available and occupied rooms to plan your next allocation.</p>
    </div>
    <div className="segmented" aria-label="Room availability">{['available', 'occupied'].map(s => <button key={s} className={status === s ? 'selected' : ''} onClick={() => setStatus(s)} aria-pressed={status === s}>{s === 'available' ? 'Available' : 'Occupied'}</button>)}</div>
  </div>
  <State {...result} retry={result.reload} empty={!result.data.length}>
    <div className="section-title">
      <h2>{status === 'available' ? 'Ready to welcome' : 'Currently occupied'}</h2>
      <span>{result.data.length} rooms</span>
    </div>
    <div className="room-grid">{result.data.map(room => <RoomCard key={room._id} room={room} />)}</div>
  </State>
  </>;
}
