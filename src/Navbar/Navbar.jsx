import  { useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { FiGrid, FiUsers, FiHome, FiCreditCard, FiPieChart, FiLogOut, FiMenu, FiX, FiArrowUpRight } from 'react-icons/fi';
const links = [['/', 'Overview', FiGrid], ['/students', 'Students', FiUsers], ['/getrooms', 'Rooms', FiHome], ['/room-status', 'Occupancy', FiPieChart], ['/phonepay', 'Payments', FiCreditCard]];
export default function Navbar() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  return <>
  <button className="mobile-toggle" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} aria-controls="sidebar" onClick={() => setOpen(!open)}>{open ? <FiX /> : <FiMenu />}</button>
  {open && <button className="nav-backdrop" aria-label="Close navigation" onClick={() => setOpen(false)} />}
  <aside id="sidebar" className={'sidebar ' + (open ? 'open' : '')}>
    <Link className="brand" to="/" onClick={() => setOpen(false)}>
      <span className="brand-mark"><FiHome /></span>
      <span>hostel<span className="brand-dot">.</span><small>MANAGER</small></span>
    </Link>
    <p className="nav-label">WORKSPACE</p>
    <nav aria-label="Main navigation">{links.map(([to, label, Icon]) => <NavLink end={to === '/'} key={to} to={to} onClick={() => setOpen(false)} className={({
          isActive
        }) => isActive || to === '/getrooms' && (location.pathname === '/rooms' || location.pathname.startsWith('/edit-room/')) ? 'nav-item active' : 'nav-item'}>
        <Icon />
        {label}
      </NavLink>)}</nav>
    <div className="sidebar-note">
      <span className="note-icon">✦</span>
      <h3>Room for better living.</h3>
      <p>One place for your people,<br />spaces, and everyday tasks.</p>
      <Link to="/add-student" onClick={() => setOpen(false)}>Add a student <FiArrowUpRight /></Link>
    </div>
    <div className="sidebar-bottom">
      <span className="avatar">A</span>
      <div>
        <strong>Administrator</strong>
        <small>Hostel management</small>
      </div>
      <Link to="/logout" aria-label="Sign out"><FiLogOut /></Link>
    </div>
  </aside>
  </>;
}
