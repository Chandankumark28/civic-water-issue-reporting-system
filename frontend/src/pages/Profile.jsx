import { useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { FileText, KeyRound, Save, UserCog } from 'lucide-react'
import api, { errorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { formatDate, initials } from '../utils/format'

export default function Profile() {
  const { user, setUser } = useAuth()
  const [form, setForm] = useState({
    first_name: user.first_name, last_name: user.last_name, email: user.email, phone: user.phone, ward: user.ward,
  })
  const [pw, setPw] = useState({ old_password: '', new_password: '' })
  const [busy, setBusy] = useState(false)

  const save = async (e) => {
    e.preventDefault(); setBusy(true)
    try {
      const { data } = await api.patch('/auth/me/', form)
      setUser(data); toast.success('Profile saved.')
    } catch (err) { toast.error(errorMessage(err)) } finally { setBusy(false) }
  }

  const changePw = async (e) => {
    e.preventDefault()
    try {
      await api.post('/auth/change-password/', pw)
      setPw({ old_password: '', new_password: '' }); toast.success('Password changed.')
    } catch (err) { toast.error(errorMessage(err)) }
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  return (
    <div className="container page fade-in" style={{ maxWidth: 860 }}>
      <div className="card card-body mb-4">
        <div className="profile-head">
          <span className="avatar lg">{initials(user.full_name)}</span>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: 24, fontWeight: 800 }}>{user.full_name}</h1>
            <p className="muted">@{user.username} · <span style={{ textTransform: 'capitalize' }}>{user.role}</span> · joined {formatDate(user.date_joined)}</p>
          </div>
          <Link to="/my-reports" className="btn btn-ghost"><FileText size={16} /> {user.reports_count} reports</Link>
        </div>
      </div>

      <form className="card card-body mb-4" onSubmit={save}>
        <div className="card-title"><UserCog size={18} /> Personal details</div>
        <div className="grid-2">
          <div className="field"><label>First name</label><input className="input" value={form.first_name} onChange={set('first_name')} /></div>
          <div className="field"><label>Last name</label><input className="input" value={form.last_name} onChange={set('last_name')} /></div>
          <div className="field"><label>Email</label><input className="input" type="email" value={form.email} onChange={set('email')} /></div>
          <div className="field"><label>Phone</label><input className="input" value={form.phone} onChange={set('phone')} /></div>
          <div className="field"><label>Ward / Area</label><input className="input" value={form.ward} onChange={set('ward')} /></div>
        </div>
        <div><button className="btn btn-primary" disabled={busy}><Save size={16} /> Save changes</button></div>
      </form>

      <form className="card card-body" onSubmit={changePw}>
        <div className="card-title"><KeyRound size={18} /> Change password</div>
        <div className="grid-2">
          <div className="field"><label>Current password</label><input className="input" type="password" required value={pw.old_password} onChange={(e) => setPw({ ...pw, old_password: e.target.value })} /></div>
          <div className="field"><label>New password</label><input className="input" type="password" required minLength={6} value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} /></div>
        </div>
        <div><button className="btn btn-dark">Update password</button></div>
      </form>
    </div>
  )
}
