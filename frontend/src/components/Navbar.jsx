import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Droplet, Map, List, PlusCircle, LayoutDashboard, FileText, LogOut, User, Menu, X, ChevronDown, ShieldCheck,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { initials } from '../utils/format'

export default function Navbar() {
  const { user, isStaff, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const ref = useRef(null)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => { setOpen(false); setMenu(false) }, [location.pathname])
  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setMenu(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const handleLogout = () => { logout(); navigate('/') }

  return (
    <header className="nav">
      <div className="container">
        <Link to="/" className="brand">
          <span className="brand-logo"><Droplet size={20} fill="#fff" /></span>
          <span>Aqua<em>Watch</em></span>
        </Link>

        <nav className={`nav-links ${open ? 'open' : ''}`}>
          <NavLink to="/map" className="nav-link"><Map size={16} /> Live Map</NavLink>
          <NavLink to="/issues" end className="nav-link"><List size={16} /> Issues</NavLink>
          {user && <NavLink to="/my-reports" className="nav-link"><FileText size={16} /> My Reports</NavLink>}
          {isStaff && <NavLink to="/dashboard" className="nav-link"><LayoutDashboard size={16} /> Dashboard</NavLink>}
        </nav>

        <div className="nav-right">
          <Link to="/report" className="btn btn-primary btn-sm"><PlusCircle size={16} /> Report Issue</Link>
          {user ? (
            <div ref={ref} style={{ position: 'relative' }}>
              <button className="user-chip" onClick={() => setMenu((m) => !m)}>
                <span className="avatar">{initials(user.full_name)}</span>
                <span className="meta">
                  <b>{user.full_name}</b>
                  <small>{user.role === 'officer' ? 'Field Officer' : user.role}</small>
                </span>
                <ChevronDown size={14} />
              </button>
              {menu && (
                <div className="dropdown fade-in">
                  <Link to="/profile"><User size={16} /> Profile</Link>
                  <Link to="/my-reports"><FileText size={16} /> My Reports</Link>
                  {isStaff && <Link to="/dashboard"><ShieldCheck size={16} /> Staff Dashboard</Link>}
                  <div className="divider" style={{ margin: '4px 0' }} />
                  <button className="danger" onClick={handleLogout}><LogOut size={16} /> Sign out</button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="btn btn-ghost btn-sm">Sign in</Link>
          )}
          <button className="nav-toggle" onClick={() => setOpen((o) => !o)} aria-label="Menu">
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  )
}
