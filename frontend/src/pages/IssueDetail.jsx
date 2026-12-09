import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { MapContainer, Marker, TileLayer } from 'react-leaflet'
import toast from 'react-hot-toast'
import {
  ArrowLeft, Calendar, Edit3, ExternalLink, History, MapPin, MessageCircle, Send, Share2, ShieldCheck,
  ThumbsUp, Trash2, User, UserCheck, AlertOctagon,
} from 'lucide-react'
import api, { errorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { CategoryTag, SeverityBadge, StatusBadge } from '../components/Badges'
import Loader from '../components/Loader'
import EmptyState from '../components/EmptyState'
import { issueIcon } from '../components/MapPins'
import { CATEGORIES, STATUSES, TILE_ATTRIBUTION, TILE_URL } from '../utils/constants'
import { formatDate, formatDateTime, initials, timeAgo } from '../utils/format'

function StaffPanel({ issue, onUpdated }) {
  const [officers, setOfficers] = useState([])
  const [status, setStatus] = useState(issue.status)
  const [assignee, setAssignee] = useState(issue.assigned_to?.id || '')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => { api.get('/auth/officers/').then(({ data }) => setOfficers(data)).catch(() => {}) }, [])

  const save = async () => {
    setBusy(true)
    try {
      const { data } = await api.post(`/issues/${issue.id}/status/`, {
        status, note, assigned_to: assignee ? Number(assignee) : null,
      })
      onUpdated(data)
      setNote('')
      toast.success('Issue updated.')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card card-body" style={{ borderColor: '#bae6fd', background: 'linear-gradient(180deg,#f0f9ff,#fff 40%)' }}>
      <div className="card-title"><ShieldCheck size={18} /> Officer actions</div>
      <div className="field">
        <label>Status</label>
        <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
          {Object.entries(STATUSES).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
        </select>
      </div>
      <div className="field">
        <label>Assign to</label>
        <select className="select" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
          <option value="">Unassigned</option>
          {officers.map((o) => <option key={o.id} value={o.id}>{o.full_name} ({o.role})</option>)}
        </select>
      </div>
      <div className="field">
        <label>Update note (visible to public)</label>
        <textarea className="textarea" style={{ minHeight: 80 }} value={note} onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Crew dispatched, expected fix by evening." />
      </div>
      <button className="btn btn-primary btn-block" onClick={save} disabled={busy}>
        {busy ? <span className="spinner sm" /> : 'Save update'}
      </button>
    </div>
  )
}

export default function IssueDetail() {
  const { id } = useParams()
  const { user, isStaff } = useAuth()
  const navigate = useNavigate()
  const [issue, setIssue] = useState(null)
  const [notFound, setNotFound] = useState(false)
  const [comments, setComments] = useState([])
  const [text, setText] = useState('')
  const [posting, setPosting] = useState(false)

  useEffect(() => {
    setIssue(null)
    api.get(`/issues/${id}/`).then(({ data }) => setIssue(data)).catch(() => setNotFound(true))
    api.get(`/issues/${id}/comments/`).then(({ data }) => setComments(data)).catch(() => {})
  }, [id])

  if (notFound) return <EmptyState icon={AlertOctagon} title="Issue not found" text="It may have been removed."
    action={<Link to="/issues" className="btn btn-primary">Back to issues</Link>} />
  if (!issue) return <Loader />

  const cat = CATEGORIES[issue.category] || CATEGORIES.other
  const CatIcon = cat.icon

  const upvote = async () => {
    if (!user) { toast('Sign in to upvote issues.', { icon: '🔒' }); navigate('/login', { state: { from: `/issues/${id}` } }); return }
    try {
      const { data } = await api.post(`/issues/${id}/upvote/`)
      setIssue((i) => ({ ...i, has_upvoted: data.upvoted, upvote_count: data.upvote_count }))
    } catch (err) { toast.error(errorMessage(err)) }
  }

  const postComment = async (e) => {
    e.preventDefault()
    if (!text.trim()) return
    setPosting(true)
    try {
      const { data } = await api.post(`/issues/${id}/comments/`, { text })
      setComments((c) => [...c, data])
      setText('')
    } catch (err) { toast.error(errorMessage(err)) } finally { setPosting(false) }
  }

  const remove = async () => {
    if (!window.confirm('Delete this report? This cannot be undone.')) return
    try {
      await api.delete(`/issues/${id}/`)
      toast.success('Report deleted.')
      navigate('/my-reports')
    } catch (err) { toast.error(errorMessage(err)) }
  }

  const share = async () => {
    try { await navigator.clipboard.writeText(window.location.href); toast.success('Link copied to clipboard.') } catch { /* ignore */ }
  }

  return (
    <div className="container page fade-in">
      <button className="btn btn-ghost btn-sm mb-4" onClick={() => navigate(-1)}><ArrowLeft size={15} /> Back</button>

      <div className="detail-layout">
        <div className="stack">
          <div className="card detail-hero">
            <div className="cover" style={{ background: `linear-gradient(135deg, ${cat.bg}, #fff)` }}>
              {issue.image ? <img src={issue.image} alt={issue.title} /> :
                <span className="thumb-icon" style={{ color: cat.color }}><CatIcon size={44} /></span>}
            </div>
            <div className="card-body">
              <div className="detail-meta">
                <StatusBadge status={issue.status} />
                <SeverityBadge severity={issue.severity} />
                <CategoryTag category={issue.category} />
                <span className="muted" style={{ fontSize: 13 }}>#{issue.id}</span>
              </div>
              <h1 className="detail-title">{issue.title}</h1>
              <div className="row wrap muted" style={{ fontSize: 13.5, gap: 16 }}>
                <span className="row" style={{ gap: 6 }}><User size={14} /> {issue.reporter.full_name}</span>
                <span className="row" style={{ gap: 6 }}><Calendar size={14} /> {formatDate(issue.created_at)} ({timeAgo(issue.created_at)})</span>
              </div>
              <p className="detail-desc">{issue.description}</p>
              <div className="divider" />
              <div className="row wrap">
                <button className={`btn btn-ghost upvote-btn ${issue.has_upvoted ? 'active' : ''}`} onClick={upvote}>
                  <ThumbsUp size={16} /> {issue.has_upvoted ? 'Upvoted' : 'Upvote'} · {issue.upvote_count}
                </button>
                <button className="btn btn-ghost" onClick={share}><Share2 size={16} /> Share</button>
                {issue.can_edit && (
                  <>
                    <Link to={`/issues/${id}/edit`} className="btn btn-ghost"><Edit3 size={16} /> Edit</Link>
                    <button className="btn btn-danger" onClick={remove}><Trash2 size={16} /> Delete</button>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="card card-body">
            <div className="card-title"><MessageCircle size={18} /> Discussion ({comments.length})</div>
            <div className="comments">
              {comments.length === 0 && <p className="muted">No comments yet. Be the first to add information.</p>}
              {comments.map((c) => (
                <div key={c.id} className="comment">
                  <span className="avatar">{initials(c.author.full_name)}</span>
                  <div className="bubble">
                    <div className="c-head">
                      <b>{c.author.full_name} {c.author.role !== 'citizen' && <span className="tag" style={{ padding: '1px 7px', marginLeft: 4, background: '#e0f2fe', color: '#0369a1' }}>Staff</span>}</b>
                      <small>{timeAgo(c.created_at)}</small>
                    </div>
                    <p>{c.text}</p>
                  </div>
                </div>
              ))}
            </div>
            {user ? (
              <form className="comment-form" onSubmit={postComment}>
                <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a comment or update…" maxLength={1000} />
                <button className="btn btn-primary" disabled={posting || !text.trim()}><Send size={16} /></button>
              </form>
            ) : (
              <p className="muted mt-4" style={{ fontSize: 14 }}><Link to="/login" style={{ color: 'var(--primary-600)', fontWeight: 700 }}>Sign in</Link> to join the discussion.</p>
            )}
          </div>
        </div>

        <div className="stack">
          {isStaff && <StaffPanel key={issue.updated_at} issue={issue} onUpdated={setIssue} />}

          <div className="card card-body">
            <div className="card-title"><MapPin size={18} /> Location</div>
            <div className="mini-map">
              <MapContainer center={[issue.latitude, issue.longitude]} zoom={15} scrollWheelZoom={false}>
                <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
                <Marker position={[issue.latitude, issue.longitude]} icon={issueIcon(issue.category, issue.status)} />
              </MapContainer>
            </div>
            <div className="info-list mt-4">
              <div className="info-row">
                <span className="ir-icon"><MapPin size={16} /></span>
                <div><small>Address</small><b>{issue.address || '—'}</b></div>
              </div>
              <div className="info-row">
                <span className="ir-icon"><UserCheck size={16} /></span>
                <div><small>Assigned officer</small><b>{issue.assigned_to?.full_name || 'Not assigned yet'}</b></div>
              </div>
            </div>
            <a className="btn btn-ghost btn-sm btn-block mt-4" target="_blank" rel="noreferrer"
              href={`https://www.google.com/maps/dir/?api=1&destination=${issue.latitude},${issue.longitude}`}>
              <ExternalLink size={14} /> Get directions
            </a>
          </div>

          <div className="card card-body">
            <div className="card-title"><History size={18} /> Status timeline</div>
            <div className="timeline">
              {issue.history.map((h) => (
                <div key={h.id} className="tl-item">
                  <span className="tl-dot" style={{ background: STATUSES[h.new_status]?.dot }} />
                  <b>{h.old_status && h.old_status !== h.new_status ? `Moved to ${h.new_status_display}` : h.old_status ? 'Update' : 'Reported'}</b>
                  {h.note && <p>{h.note}</p>}
                  <small>{formatDateTime(h.created_at)} · {h.changed_by?.full_name || 'System'}</small>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
