import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BrandLogo from './BrandLogo';
import RevealText from './ui/reveal-text';

function Icon({ type }) {
  const paths = {
    dashboard: <><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/></>,
    reports: <><path d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></>,
    profile: <><circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[type]}</svg>;
}

export default function DashboardSidebar() {
  const { logout } = useAuth();
  return (
    <aside className="dashboard-sidebar">
      <Link to="/dashboard" className="dashboard-side-brand">
        <span className="sidebar-brand-lockup">
          <BrandLogo variant="light" markOnly className="sidebar-brand-mark" />
          <span className="sidebar-brand-type">
            <RevealText text="Sweety" className="sidebar-brand-name" delay={0.08} letterDelay={0.06} />
            <small>Blood Glucose Tracker</small>
          </span>
        </span>
        <BrandLogo variant="light" markOnly className="sidebar-brand-compact" />
      </Link>
      <div className="dashboard-side-label">WORKSPACE</div>
      <nav className="dashboard-side-nav" aria-label="Dashboard navigation">
        <NavLink to="/dashboard" className={({ isActive }) => `dashboard-nav-link ${isActive ? 'active' : ''}`}><Icon type="dashboard" /><span>Dashboard</span></NavLink>
        <NavLink to="/reports" className={({ isActive }) => `dashboard-nav-link ${isActive ? 'active' : ''}`}><Icon type="reports" /><span>Reports</span></NavLink>
        <NavLink to="/profile" className={({ isActive }) => `dashboard-nav-link ${isActive ? 'active' : ''}`}><Icon type="profile" /><span>Health profile</span></NavLink>
      </nav>
      <button type="button" onClick={logout} className="dashboard-logout"><Icon type="logout" /><span>Log out</span></button>
      <div className="dashboard-side-note"><span className="side-note-heart">♥</span><p>Small steps make a big difference.</p></div>
    </aside>
  );
}
