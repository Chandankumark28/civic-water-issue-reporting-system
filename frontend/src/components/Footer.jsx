import { Link } from 'react-router-dom'
import { Droplet } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div>
          <div className="brand"><span className="brand-logo"><Droplet size={18} fill="#fff" /></span><span>AquaWatch</span></div>
          <p className="mt-2">Every drop counts. Report water issues, track repairs, hold your city accountable.</p>
        </div>
        <div className="footer-links">
          <Link to="/map">Live Map</Link>
          <Link to="/issues">All Issues</Link>
          <Link to="/report">Report</Link>
        </div>
        <small>© {new Date().getFullYear()} AquaWatch · Civic Water Issue Reporting System</small>
      </div>
    </footer>
  )
}
