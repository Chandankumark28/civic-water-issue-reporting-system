import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapContainer, Marker, TileLayer } from 'react-leaflet'
import {
  ArrowRight, Camera, CheckCircle2, ClipboardCheck, Clock, MapPin, ShieldCheck, Users, Wrench, Zap, AlertTriangle,
} from 'lucide-react'
import api from '../api/client'
import IssueCard from '../components/IssueCard'
import { CardSkeleton } from '../components/Loader'
import { issueIcon } from '../components/MapPins'
import { DEFAULT_CENTER, TILE_ATTRIBUTION, TILE_URL } from '../utils/constants'
import { formatHours } from '../utils/format'

const STEPS = [
  { icon: Camera, color: '#0ea5e9', title: 'Snap & describe', text: 'Take a photo of the leak, overflow or contamination and add a short description.' },
  { icon: MapPin, color: '#14b8a6', title: 'Pin the location', text: 'Use GPS or tap the map. We warn you if a similar issue is already reported nearby.' },
  { icon: Wrench, color: '#8b5cf6', title: 'Officers take action', text: 'Municipal staff verify, assign a field crew and update progress in real time.' },
  { icon: CheckCircle2, color: '#10b981', title: 'Track to resolution', text: 'Follow the full status timeline, comment and upvote to raise priority.' },
]

export default function Home() {
  const [stats, setStats] = useState(null)
  const [recent, setRecent] = useState(null)
  const [markers, setMarkers] = useState([])

  useEffect(() => {
    api.get('/stats/').then(({ data }) => setStats(data)).catch(() => {})
    api.get('/issues/', { params: { page_size: 6 } }).then(({ data }) => setRecent(data.results)).catch(() => setRecent([]))
    api.get('/issues/map/', { params: { open: true } }).then(({ data }) => setMarkers(data)).catch(() => {})
  }, [])

  const t = stats?.totals
  const open = t ? t.pending + t.verified + t.in_progress : 0

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="fade-in">
            <span className="eyebrow"><b>LIVE</b> {open || '—'} open water issues in your city</span>
            <h1>Every drop counts.<br /><span className="grad">Report it. Track it. Fix it.</span></h1>
            <p className="lead">
              AquaWatch connects citizens with municipal water authorities. Report leaks, supply failures and
              contamination on a live map — and watch them get resolved.
            </p>
            <div className="hero-cta">
              <Link to="/report" className="btn btn-primary btn-lg">Report an Issue <ArrowRight size={18} /></Link>
              <Link to="/map" className="btn btn-outline-light btn-lg"><MapPin size={18} /> Explore Live Map</Link>
            </div>
            <div className="hero-trust">
              <div><ShieldCheck size={16} /> Secure JWT accounts</div>
              <div><Zap size={16} /> Real-time status</div>
              <div><Users size={16} /> {stats?.citizens ?? '—'} citizens</div>
            </div>
          </div>

          <div className="hero-visual fade-in">
            <MapContainer center={DEFAULT_CENTER} zoom={11} zoomControl={false} scrollWheelZoom={false} attributionControl={false}>
              <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
              {markers.map((m) => (
                <Marker key={m.id} position={[m.latitude, m.longitude]} icon={issueIcon(m.category, m.status)} />
              ))}
            </MapContainer>
            <div className="floating-card" style={{ top: 18, left: 18 }}>
              <span className="fc-icon" style={{ background: '#ef4444' }}><AlertTriangle size={18} /></span>
              <div><b>{t?.critical_open ?? '—'} critical</b><small>issues need attention</small></div>
            </div>
            <div className="floating-card" style={{ bottom: 18, right: 18 }}>
              <span className="fc-icon" style={{ background: '#10b981' }}><CheckCircle2 size={18} /></span>
              <div><b>{stats ? `${stats.resolution_rate}%` : '—'} resolved</b><small>avg. {formatHours(stats?.avg_resolution_hours)} to fix</small></div>
            </div>
          </div>
        </div>
      </section>

      <section className="container stats-strip">
        <div className="stats-grid">
          {[
            { label: 'Total reports', value: t?.total, icon: ClipboardCheck, c: '#0284c7', bg: '#e0f2fe' },
            { label: 'Currently open', value: open, icon: Clock, c: '#d97706', bg: '#fef3c7' },
            { label: 'Resolved', value: t?.resolved, icon: CheckCircle2, c: '#059669', bg: '#d1fae5' },
            { label: 'Avg. resolution time', value: formatHours(stats?.avg_resolution_hours), icon: Zap, c: '#7c3aed', bg: '#ede9fe' },
          ].map((s) => (
            <div key={s.label} className="card stat-card">
              <span className="stat-icon" style={{ background: s.bg, color: s.c }}><s.icon size={24} /></span>
              <div>
                <div className="value">{s.value ?? '—'}</div>
                <div className="label">{s.label}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <span className="kicker">How it works</span>
          <h2>From complaint to fix in four steps</h2>
          <p>A transparent pipeline between residents and the water department — no phone queues, no lost paperwork.</p>
        </div>
        <div className="steps">
          {STEPS.map((s, i) => (
            <div key={s.title} className="card step">
              <span className="num">0{i + 1}</span>
              <span className="s-icon" style={{ background: s.color }}><s.icon size={22} /></span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container section">
        <div className="page-head">
          <div>
            <h2 style={{ fontSize: 28, fontWeight: 800 }}>Recently reported</h2>
            <p className="muted mt-2">The latest issues raised by your neighbours.</p>
          </div>
          <Link to="/issues" className="btn btn-ghost">View all issues <ArrowRight size={16} /></Link>
        </div>
        {recent === null ? <CardSkeleton count={3} /> : (
          <div className="issues-grid">{recent.map((i) => <IssueCard key={i.id} issue={i} />)}</div>
        )}

        <div className="cta-band">
          <div>
            <h2>Spotted a leak on your street?</h2>
            <p>It takes less than a minute to report. Your report helps save thousands of litres.</p>
          </div>
          <Link to="/report" className="btn btn-white btn-lg">Report now <ArrowRight size={18} /></Link>
        </div>
      </section>
    </>
  )
}
