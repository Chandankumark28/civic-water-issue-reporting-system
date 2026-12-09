import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import toast from 'react-hot-toast'
import { AlertTriangle, Crosshair, ImagePlus, MapPin, Send, Trash2, X, Info } from 'lucide-react'
import api, { errorMessage, fieldErrors } from '../api/client'
import { pickIcon } from '../components/MapPins'
import Loader from '../components/Loader'
import { CATEGORIES, DEFAULT_CENTER, SEVERITIES, TILE_ATTRIBUTION, TILE_URL } from '../utils/constants'

function ClickToPick({ onPick }) {
  useMapEvents({ click: (e) => onPick([e.latlng.lat, e.latlng.lng]) })
  return null
}
function Recenter({ pos }) {
  const map = useMap()
  useEffect(() => { if (pos) map.setView(pos, Math.max(map.getZoom(), 15)) }, [pos, map])
  return null
}

/** Free reverse geocoding via OpenStreetMap Nominatim (best effort). */
async function reverseGeocode([lat, lng]) {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=17`)
    const d = await r.json()
    const a = d.address || {}
    return {
      address: d.display_name?.split(',').slice(0, 4).join(',') || '',
      ward: a.suburb || a.neighbourhood || a.city_district || a.quarter || '',
    }
  } catch {
    return null
  }
}

const EMPTY = { title: '', description: '', category: '', severity: 'medium', address: '', ward: '' }

export default function ReportIssue() {
  const { id } = useParams()
  const editing = !!id
  const navigate = useNavigate()
  const fileRef = useRef(null)
  const [form, setForm] = useState(EMPTY)
  const [pos, setPos] = useState(null)
  const [recenter, setRecenter] = useState(null)
  const [image, setImage] = useState(null)
  const [preview, setPreview] = useState(null)
  const [drag, setDrag] = useState(false)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [locating, setLocating] = useState(false)
  const [nearby, setNearby] = useState([])
  const [loading, setLoading] = useState(editing)

  useEffect(() => {
    if (!editing) return
    api.get(`/issues/${id}/`).then(({ data }) => {
      if (!data.can_edit) { toast.error('This report can no longer be edited.'); navigate(`/issues/${id}`); return }
      setForm({
        title: data.title, description: data.description, category: data.category,
        severity: data.severity, address: data.address, ward: data.ward,
      })
      setPos([data.latitude, data.longitude]); setRecenter([data.latitude, data.longitude])
      if (data.image) setPreview(data.image)
    }).finally(() => setLoading(false))
  }, [id, editing, navigate])

  // Warn about possible duplicates near the chosen point.
  useEffect(() => {
    if (!pos || editing) return
    const t = setTimeout(() => {
      api.get('/issues/nearby/', { params: { lat: pos[0], lng: pos[1], radius: 0.4 } })
        .then(({ data }) => setNearby(data)).catch(() => setNearby([]))
    }, 300)
    return () => clearTimeout(t)
  }, [pos, editing])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const pick = async (p, fly = false) => {
    setPos(p)
    if (fly) setRecenter(p)
    const geo = await reverseGeocode(p)
    if (geo) setForm((f) => ({ ...f, address: geo.address || f.address, ward: geo.ward || f.ward }))
  }

  const useMyLocation = () => {
    if (!navigator.geolocation) return toast.error('Geolocation is not supported by your browser.')
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (p) => { pick([p.coords.latitude, p.coords.longitude], true); setLocating(false) },
      () => { toast.error('Could not get your location. Tap the map instead.'); setLocating(false) },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  const handleFile = (file) => {
    if (!file) return
    if (!file.type.startsWith('image/')) return toast.error('Please choose an image file.')
    if (file.size > 5 * 1024 * 1024) return toast.error('Image must be under 5 MB.')
    setImage(file)
    setPreview(URL.createObjectURL(file))
  }

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.category) errs.category = 'Choose a category.'
    if (!pos) errs.location = 'Pick the location on the map.'
    if (Object.keys(errs).length) { setErrors(errs); toast.error(Object.values(errs)[0]); return }

    const fd = new FormData()
    Object.entries(form).forEach(([k, v]) => fd.append(k, v))
    fd.append('latitude', pos[0].toFixed(6))
    fd.append('longitude', pos[1].toFixed(6))
    if (image) fd.append('image', image)

    setBusy(true); setErrors({})
    try {
      const { data } = editing ? await api.patch(`/issues/${id}/`, fd) : await api.post('/issues/', fd)
      toast.success(editing ? 'Report updated.' : 'Issue reported! Thank you for helping your city.')
      navigate(`/issues/${data.id}`)
    } catch (err) {
      setErrors(fieldErrors(err))
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Loader />

  return (
    <div className="container page">
      <div className="page-head">
        <div>
          <h1>{editing ? 'Edit your report' : 'Report a water issue'}</h1>
          <p>Accurate details and a photo help officers respond faster.</p>
        </div>
      </div>

      <form className="report-layout" onSubmit={submit}>
        <div className="stack">
          <div className="card card-body">
            <div className="card-title"><Info size={18} /> What's the problem?</div>
            <div className="field">
              <label>Category</label>
              <div className="cat-grid">
                {Object.entries(CATEGORIES).map(([k, c]) => (
                  <button type="button" key={k} className={`cat-option ${form.category === k ? 'active' : ''}`}
                    onClick={() => setForm({ ...form, category: k })}>
                    <span className="cat-icon" style={{ background: c.bg, color: c.color }}><c.icon size={20} /></span>
                    {c.label}
                  </button>
                ))}
              </div>
              {errors.category && <span className="error">{errors.category}</span>}
            </div>
            <div className="field">
              <label>Title</label>
              <input className={`input ${errors.title ? 'has-error' : ''}`} required maxLength={150} value={form.title}
                onChange={set('title')} placeholder="e.g. Burst pipeline flooding 5th Cross road" />
              {errors.title && <span className="error">{errors.title}</span>}
            </div>
            <div className="field">
              <label>Description</label>
              <textarea className={`textarea ${errors.description ? 'has-error' : ''}`} required value={form.description}
                onChange={set('description')} placeholder="Since when? How bad is it? Any landmarks nearby?" />
              {errors.description && <span className="error">{errors.description}</span>}
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Severity</label>
              <div className="chip-group">
                {Object.entries(SEVERITIES).map(([k, s]) => (
                  <button type="button" key={k} className={`chip ${form.severity === k ? 'active' : ''}`}
                    onClick={() => setForm({ ...form, severity: k })}>
                    <span className="dot" style={{ background: s.dot }} /> {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="card card-body">
            <div className="card-title"><ImagePlus size={18} /> Photo evidence <span className="muted" style={{ fontWeight: 500, fontSize: 13 }}>(optional)</span></div>
            {preview ? (
              <div className="preview-img">
                <img src={preview} alt="preview" />
                <button type="button" className="btn btn-danger btn-sm" onClick={() => { setImage(null); setPreview(null) }}>
                  <Trash2 size={14} /> Remove
                </button>
              </div>
            ) : (
              <div className={`dropzone ${drag ? 'drag' : ''}`} onClick={() => fileRef.current.click()}
                onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
                onDrop={(e) => { e.preventDefault(); setDrag(false); handleFile(e.dataTransfer.files[0]) }}>
                <ImagePlus size={32} />
                <div><b>Click to upload</b> or drag & drop</div>
                <div>PNG, JPG up to 5 MB</div>
              </div>
            )}
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => handleFile(e.target.files[0])} />
            {errors.image && <span className="error">{errors.image}</span>}
          </div>
        </div>

        <div className="stack" style={{ position: 'sticky', top: 'calc(var(--nav-h) + 20px)' }}>
          <div className="card card-body">
            <div className="card-title"><MapPin size={18} /> Location</div>
            <div className="picker-map">
              <MapContainer center={pos || DEFAULT_CENTER} zoom={pos ? 15 : 12}>
                <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
                <ClickToPick onPick={(p) => pick(p)} />
                <Recenter pos={recenter} />
                {pos && (
                  <Marker position={pos} icon={pickIcon} draggable
                    eventHandlers={{ dragend: (e) => { const ll = e.target.getLatLng(); pick([ll.lat, ll.lng]) } }} />
                )}
              </MapContainer>
            </div>
            <div className="picker-tools">
              <button type="button" className="btn btn-ghost btn-sm" onClick={useMyLocation} disabled={locating}>
                <Crosshair size={15} /> {locating ? 'Locating…' : 'Use my location'}
              </button>
              {pos && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPos(null)}><X size={15} /> Clear</button>}
              <span className="coords" style={{ marginLeft: 'auto', alignSelf: 'center' }}>
                {pos ? `${pos[0].toFixed(5)}, ${pos[1].toFixed(5)}` : 'Tap the map to drop a pin'}
              </span>
            </div>
            {errors.location && <span className="error" style={{ fontSize: 12, color: 'var(--danger)' }}>{errors.location}</span>}
            <div className="grid-2">
              <div className="field">
                <label>Address / landmark</label>
                <input className="input" value={form.address} onChange={set('address')} placeholder="Near City Market" />
              </div>
              <div className="field">
                <label>Ward / Area</label>
                <input className="input" value={form.ward} onChange={set('ward')} placeholder="Jayanagar" />
              </div>
            </div>

            {nearby.length > 0 && (
              <div className="nearby-box fade-in">
                <h4><AlertTriangle size={16} /> {nearby.length} open issue{nearby.length > 1 ? 's' : ''} already reported nearby</h4>
                <p className="muted" style={{ fontSize: 12.5, marginBottom: 6 }}>If it's the same problem, upvote it instead of filing a duplicate.</p>
                {nearby.slice(0, 3).map((n) => (
                  <Link key={n.id} to={`/issues/${n.id}`} target="_blank">
                    <span>{n.title}</span><span className="muted">{n.distance_m} m</span>
                  </Link>
                ))}
              </div>
            )}

            <button className="btn btn-primary btn-lg btn-block mt-4" disabled={busy}>
              {busy ? <span className="spinner sm" /> : <><Send size={17} /> {editing ? 'Save changes' : 'Submit report'}</>}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
