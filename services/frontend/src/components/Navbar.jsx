import { Link, useLocation } from 'react-router-dom';
import { Activity, Train, LayoutDashboard } from 'lucide-react';
import './Navbar.css';

export default function Navbar() {
  const location = useLocation();

  return (
    <nav className="main-navbar">
      <div className="navbar-brand">
        <Train className="brand-icon" />
        <span className="brand-text">MetroBAKU <span>Twin</span></span>
      </div>
      <div className="navbar-links">
        <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>
          <Activity size={18} />
          <span>Ana Səhifə</span>
        </Link>
        <Link to="/statistics" className={`nav-link ${location.pathname === '/statistics' ? 'active' : ''}`}>
          <LayoutDashboard size={18} />
          <span>Statistika</span>
        </Link>
      </div>
    </nav>
  );
}
