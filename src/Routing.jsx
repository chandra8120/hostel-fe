import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar/Navbar';
import useAuth from './hooks/useAuth';
import { ErrorBoundary, State } from './components/UI';

const Home = lazy(() => import('./Home/Home')),
  Students = lazy(() => import('./students/GetStudents')),
  AddStudent = lazy(() => import('./students/AddStudents')),
  Rooms = lazy(() => import('./Room/GetRooms')),
  RoomForm = lazy(() => import('./Room/AddRoom')),
  RoomStatus = lazy(() => import('./Room/RoomStatus')),
  Payments = lazy(() => import('./phonepay/Phonepay')),
  Login = lazy(() => import('./login/Login')),
  Logout = lazy(() => import('./login/Logout'));


function Protected() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) return <Navigate to="/login" state={{
    from: location.pathname
  }} replace />;
  
  return <div className="workspace">
    <Navbar />
    <main id="main-content" className="main-content">
      <div className="topbar">
        <span>Management workspace</span>
        <span className="admin-chip"><span className="avatar small">A</span>Administrator</span>
      </div>
      <div className="page-content"><Outlet /></div>
      <footer>Hostel Manager <span>A little more organized. Every day.</span></footer>
    </main>
  </div>;
}

export default function Routing() {
  return <BrowserRouter>
    <a href="#main-content" className="skip-link">Skip to content</a>

    <ErrorBoundary> 

      <Suspense fallback={<State loading />}><Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/logout" element={<Logout />} />
        <Route element={<Protected />}>
        <Route index element={<Home />} />
        <Route path="students" element={<Students />} />
        <Route path="add-student" element={<AddStudent />} />
        <Route path="getrooms" element={<Rooms />} />
        <Route path="rooms" element={<RoomForm />} />
        <Route path="edit-room/:id" element={<RoomForm />} />
        <Route path="room-status" element={<RoomStatus />} />
        <Route path="phonepay" element={<Payments />} />
        <Route path="*" element={<div className="state"><h1>Page not found</h1><a className="button" href="/">Back to overview</a></div>} />

      </Route>
    </Routes>
    </Suspense>
    </ErrorBoundary>
  </BrowserRouter>;
}
   