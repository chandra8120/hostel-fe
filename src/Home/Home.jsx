import { Link } from 'react-router-dom';
import { FiUsers, FiHome, FiArrowUpRight, FiPlus, FiCreditCard, FiArrowRight } from 'react-icons/fi';
import useCollection from '../hooks/useCollection';
import { Heading, State, money, Badge } from '../components/UI';
export default function Home() {
  const students = useCollection('/students'),
    rooms = useCollection('/rooms');
  const active = students.data.filter(s => !s.vacate),
    available = rooms.data.filter(r => r.status === 'available');
  const due = active.reduce((sum, s) => sum + (Number(s.dueAmount) || 0), 0);
  const stats = [['Active students', active.length, FiUsers, 'People who call this home', 'mint'], ['Total rooms', rooms.data.length, FiHome, 'Spaces in your hostel', 'blue'], ['Available rooms', available.length, FiHome, 'Ready for a new beginning', 'peach'], ['Outstanding dues', money(due), FiCreditCard, 'Across active students', 'lavender']];
  return <>
  <Heading eyebrow="YOUR HOSTEL, AT A GLANCE" title="A good day starts here." description="A clear view of your people, spaces, and everything in between." action={<Link className="button" to="/add-student"><FiPlus />Add student</Link>} />
  <State loading={students.loading || rooms.loading} error={students.error || rooms.error} retry={() => {
      students.reload();
      rooms.reload();
    }}>
    <section className="stats-grid">{stats.map(([label, value, Icon, caption, color]) => <article className="stat-card" key={label}>
        <div className="stat-top">
          <span>{label}</span>
          <span className={'stat-icon ' + color}><Icon /></span>
        </div>
        <strong>{value}</strong>
        <small>{caption}</small>
      </article>)}</section>
    <section className="overview-banner">
      <div>
        <span className="eyebrow">A PLACE TO BELONG</span>
        <h2>Great spaces. Better experiences.</h2>
        <p>Keep your hostel running smoothly, one detail at a time.</p>
        <Link to="/room-status">Explore room availability <FiArrowRight /></Link>
      </div>
      <div className="banner-house" aria-hidden="true"><FiHome /></div>
    </section>
    <div className="dashboard-grid">
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Recent students</h2>
            <p>The latest additions to your community.</p>
          </div>
          <Link className="text-link" to="/students">View all <FiArrowUpRight /></Link>
        </div>
        <State empty={!students.data.length}><div className="table-wrap"><table>
              <thead><tr>
                  <th>Student</th>
                  <th>Room</th>
                  <th>Status</th>
                </tr></thead>
              <tbody>{[...students.data].sort((a, b) => new Date(b.dateOfJoining) - new Date(a.dateOfJoining)).slice(0, 5).map(s => <tr key={s._id}>
                  <td><div className="person">
                      <span className="avatar">{s.name?.charAt(0) || 'S'}</span>
                      <span>
                        <strong>{s.name}</strong>
                        <small>{s.phone}</small>
                      </span>
                    </div></td>
                  <td>{s.roomId?.roomNo ?? 'Unassigned'}</td>
                  <td><Badge positive={!s.vacate}>{s.vacate ? 'Vacated' : 'Active'}</Badge></td>
                </tr>)}</tbody>
            </table></div></State>
      </section>
      <section className="panel quick-panel">
        <div className="panel-heading"><div>
            <h2>Make things happen</h2>
            <p>Your everyday essentials.</p>
          </div></div>
        {[['/add-student', 'Register a student', 'Welcome someone new', FiUsers], ['/rooms', 'Add a room', 'Make space for more', FiHome], ['/phonepay', 'View payments', 'Keep records in order', FiCreditCard]].map(([to, title, desc, Icon]) => <Link className="quick-link" key={to} to={to}>
          <span className="quick-icon"><Icon /></span>
          <span>
            <strong>{title}</strong>
            <small>{desc}</small>
          </span>
          <FiArrowUpRight />
        </Link>)}
      </section>
    </div>
  </State>
  </>;
}
