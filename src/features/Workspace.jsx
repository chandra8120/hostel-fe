import { lazy, Suspense, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, NavLink, Link, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import { ErrorBoundary, State } from '../components/UI';
import { useLanguage, LanguageSelect } from '../context/Language';
const Login = lazy(() => import('../login/Login'));
const RegisterHostel = lazy(() => import('../login/RegisterHostel'));
const Logout = lazy(() => import('../login/Logout'));
const AddStudent = lazy(() => import('../students/AddStudents'));
const RoomForm = lazy(() => import('../Room/AddRoom'));
const Rooms = lazy(() => import('../Room/GetRooms'));
const Students = lazy(() => import('./Students'));
const Resident = lazy(() => import('./Resident'));
const Finance = lazy(() => import('./Finance'));
const Operations = lazy(() => import('./Operations'));
const Settings = lazy(() => import('./Settings'));
const Beds = lazy(() => import('./Beds'));
const Portal = lazy(() => import('./Portal'));
const PublicHostel = lazy(() => import('./PublicHostel'));
const Account = lazy(() => import('./Account'));
const links = [['/', 'Overview'], ['/students', 'Students'], ['/getrooms', 'Rooms'], ['/beds', 'Beds'], ['/fees', 'Fees'], ['/payments', 'Payments'], ['/complaints', 'Complaints'], ['/notices', 'Notices'], ['/meals', 'Meals'], ['/visitors', 'Visitors'], ['/leaves', 'Leave'], ['/account', 'Account']];
const management = [['/reports', 'Reports'], ['/expenses', 'Expenses'], ['/admissions', 'Admissions'], ['/reminders', 'Reminders']];
function Layout() {
  const auth = useAuth(), location = useLocation(), { t } = useLanguage();
  const [open, setOpen] = useState(false);
  if (!auth.isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (auth.loading || auth.error) return <State loading={auth.loading} error={auth.error} retry={auth.reloadAccount} />;
  if (!auth.user) return <Navigate to="/login" replace />;
  if (!auth.branch && location.pathname !== '/settings') return <Navigate to="/settings" replace />;
  return <div className="workspace"><a href="#main-content" className="skip-link">Skip to content</a><button className="mobile-toggle" aria-label="Toggle navigation" aria-expanded={open} onClick={() => setOpen(v => !v)}>☰</button>{open && <button className="nav-backdrop" aria-label="Close navigation" onClick={() => setOpen(false)} />}
    <aside className={'sidebar ' + (open ? 'open' : '')}><Link className="brand" to="/">hostel<span className="brand-dot">.</span></Link><p className="nav-label">{t('Hostel Manager')}</p><nav aria-label="Main navigation">{[...links, ...(auth.canManage ? management : []), ...(auth.user.role === 'owner' ? [['/settings', 'Settings']] : [])].map(([to, label]) => <NavLink end={to === '/'} to={to} key={to} className={({ isActive }) => 'nav-item ' + (isActive ? 'active' : '')} onClick={() => setOpen(false)}>{t(label)}</NavLink>)}</nav><div className="sidebar-bottom"><div><strong>{auth.user.name}</strong><small>{auth.user.role}</small></div><Link to="/logout">{t('Sign out')}</Link></div></aside>
    <main id="main-content" className="main-content"><div className="topbar"><label className="branch-picker"><span className="sr-only">{t('Branch')}</span><select aria-label="Branch" value={auth.branch} onChange={e => auth.selectBranch(e.target.value)}>{auth.branches.map(b => <option key={b._id} value={b._id}>{b.name}</option>)}</select></label><LanguageSelect /></div><div className="page-content" key={auth.branch}><Outlet /></div><footer>Hostel Manager <span>People. Spaces. Everyday, organized.</span></footer></main>
  </div>;
}
function Manager({ children }) { const { canManage } = useAuth(); return canManage ? children : <State error="This screen requires owner or manager access." />; }
function Owner({ children }) { const { user } = useAuth(); return user?.role === 'owner' ? children : <State error="This screen requires owner access." />; }
export default function Workspace() {
  return <BrowserRouter><ErrorBoundary><Suspense fallback={<State loading />}><Routes>
    <Route path="/login" element={<Login />} /><Route path="/register" element={<RegisterHostel />} /><Route path="/logout" element={<Logout />} />
    <Route path="/student/*" element={<Portal />} /><Route path="/hostel/:slug" element={<PublicHostel />} />
    <Route element={<Layout />}>
      <Route index element={<Finance mode="dashboard" />} />
      <Route path="students" element={<Students />} /><Route path="students/:id" element={<Manager><Resident /></Manager>} />
      <Route path="add-student" element={<Manager><AddStudent /></Manager>} /><Route path="getrooms" element={<Rooms />} />
      <Route path="rooms" element={<Manager><RoomForm /></Manager>} /><Route path="edit-room/:id" element={<Manager><RoomForm /></Manager>} />
      <Route path="beds" element={<Beds />} /><Route path="room-status" element={<Beds />} />
      <Route path="fees" element={<Finance mode="fees" />} /><Route path="payments" element={<Finance mode="payments" />} />
      <Route path="phonepay" element={<Navigate to="/payments" replace />} />
      <Route path="reports" element={<Manager><Finance mode="reports" /></Manager>} /><Route path="expenses" element={<Manager><Finance mode="expenses" /></Manager>} />
      <Route path="reminders" element={<Manager><Finance mode="reminders" /></Manager>} />
      {['complaints', 'notices', 'meals', 'visitors', 'leaves'].map(mode => <Route key={mode} path={mode} element={<Operations mode={mode} />} />)}
      <Route path="admissions" element={<Manager><Operations mode="admissions" /></Manager>} />
      <Route path="settings" element={<Owner><Settings /></Owner>} />
      <Route path="account" element={<Account />} />
      <Route path="*" element={<div className="state"><h1>Page not found</h1><Link to="/">Back to overview</Link></div>} />
    </Route>
  </Routes></Suspense></ErrorBoundary></BrowserRouter>;
}
