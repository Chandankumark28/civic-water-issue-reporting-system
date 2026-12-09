import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import { Search, Plus, Crosshair, MapPin } from 'lucide-react'
import api from '../api/client'
import { CategoryIcon, SeverityBadge, StatusBadge } from '../components/Badges'
import { issueIcon } from '../components/MapPins'
import { CATEGORIES, DEFAULT_CENTER, STATUSES, TILE_ATTRIBUTION, TILE_URL } from '../utils/constants'
import { timeAgo } from '../utils/format'

function FlyTo({ target }) {
  const map = useMap()
  useEffect(() => { if (target) map.flyTo(target, 15, { duration: 0.8 }) }, [target, map])
  return null
}

function LocateButton() {
  const map = useMap()
  return (
    <button className="icon-btn map-fab" title="My location" style={{ boxShadow: 'var(--shadow)' }}
      onClick={() => map.locate({ setView: true, maxZoom: 15 })}>
      <Crosshair size={18} />
    </button>
  )
}

export default function MapPage() {
  const [issues, setIssues] = useState([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('open')
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState('')
  const [active, setActive] = useState(null)
  const [flyTarget, setFlyTarget] = useState(null)
  const markerRefs = useRef({})

  useEffect(() => {
    setLoading(true)
    const params = {}
    if (status === 'open') params.open = true
    else if (status) params.status = status
    if (category) params.category = category
    if (search) params.search = search
    const t = setTimeout(() => {
      api.get('/issues/map/', { params }).then(({ data }) => setIssues(data)).finally(() => setLoading(false))
    }, 250)
    return () => clearTimeout(t)
  }, [status, category, search])

  const select = (issue) => {
    setActive(issue.id)
    setFlyTarget([issue.latitude, issue.longitude])
    setTimeout(() => markerRefs.current[issue.id]?.openPopup(), 850)
  }

  const counts = useMemo(() => {
    const c = {}
    issues.forEach((i) => { c[i.status] = (c[i.status] || 0) + 1 })
    return c
  }, [issues])

  return (
    <div className="map-layout">
      <aside className="map-sidebar">
        <div className="sb-head">
          <h2>Live Issue Map</h2>
          <p>{loading ? 'Loading…' : `${issues.length} issues shown`} · click a pin for details</p>
        </div>
        <div className="sb-filters">
          <div className="input-icon">
            <Search size={16} />
            <input className="input" placeholder="Search title, area…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div>
            <div className="sb-label mb-4" style={{ marginBottom: 8 }}>Status</div>
            <div className="chip-group">
              {[['open', 'Open'], ['', 'All'], ['resolved', 'Resolved']].map(([v, l]) => (
                <button key={l} className={`chip ${status === v ? 'active' : ''}`} onClick={() => setStatus(v)}>{l}</button>
              ))}
            </div>
          </div>
          <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {Object.entries(CATEGORIES).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
          </select>
        </div>
        <div className="map-list">
          {issues.map((i) => (
            <div key={i.id} className={`map-item ${active === i.id ? 'active' : ''}`} onClick={() => select(i)}>
              <CategoryIcon category={i.category} />
              <div style={{ minWidth: 0 }}>
                <h4>{i.title}</h4>
                <div className="mi-meta">
                  <StatusBadge status={i.status} />
                  <span><MapPin size={11} /> {i.ward || 'Pinned'}</span>
                  <span>{timeAgo(i.created_at)}</span>
                </div>
              </div>
            </div>
          ))}
          {!loading && !issues.length && <p className="muted" style={{ padding: 20, textAlign: 'center' }}>No issues match these filters.</p>}
        </div>
        <div style={{ padding: 14, borderTop: '1px solid var(--border)' }}>
          <Link to="/report" className="btn btn-primary btn-block"><Plus size={16} /> Report a new issue</Link>
        </div>
      </aside>

      <div className="map-canvas">
        <MapContainer center={DEFAULT_CENTER} zoom={12}>
          <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
          <FlyTo target={flyTarget} />
          <LocateButton />
          {issues.map((i) => (
            <Marker
              key={i.id}
              position={[i.latitude, i.longitude]}
              icon={issueIcon(i.category, i.status, active === i.id)}
              ref={(r) => { if (r) markerRefs.current[i.id] = r }}
              eventHandlers={{ click: () => setActive(i.id) }}
            >
              <Popup>
                <div className="popup">
                  <h4>{i.title}</h4>
                  <div className="p-meta">
                    <StatusBadge status={i.status} />
                    <SeverityBadge severity={i.severity} />
                  </div>
                  <div className="p-addr">{i.address || i.ward} · 👍 {i.upvote_count}</div>
                  <Link to={`/issues/${i.id}`} className="btn btn-primary btn-sm btn-block">View details</Link>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
        <div className="map-legend">
          <b>Status</b>
          {Object.entries(STATUSES).map(([k, s]) => (
            <div key={k}><span className="dot" style={{ background: s.dot }} /> {s.label} {counts[k] ? `(${counts[k]})` : ''}</div>
          ))}
        </div>
      </div>
    </div>
  )
}
