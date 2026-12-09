import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Eye, EyeOff, Lock, User, MapPinned, BellRing, BarChart3 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../api/client'

export function AuthSide() {
  return (
    <div className="auth-side">
      <h2>Clean water is a civic right.</h2>
      <p>Join thousands of residents helping the city find and fix water problems faster.</p>
      {[
        { icon: MapPinned, t: 'Pin issues on a live map', d: 'Precise, location-based reports with photos.' },
        { icon: BellRing, t: 'Track every update', d: 'See verification, crew dispatch and resolution.' },
        { icon: BarChart3, t: 'Transparent performance', d: 'Ward-wise resolution rates, open to everyone.' },
      ].map((f) => (
        <div key={f.t} className="auth-feature">
          <span className="af-icon"><f.icon size={20} /></span>
          <div><b>{f.t}</b><span>{f.d}</span></div>
        </div>
      ))}
    </div>
  )
}

const DEMO = [
  { u: 'citizen', p: 'citizen123', label: 'Citizen' },
  { u: 'officer', p: 'officer123', label: 'Officer' },
  { u: 'admin', p: 'admin123', label: 'Admin' },
]

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ username: '', password: '' })
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)

  const submit = async (e, creds = form) => {
    e?.preventDefault()
    setBusy(true)
    try {
      const user = await login(creds.username, creds.password)
      toast.success(`Welcome back, ${user.first_name || user.username}!`)
      const dest = location.state?.from || (user.is_staff_member ? '/dashboard' : '/')
      navigate(dest, { replace: true })
    } catch (err) {
      toast.error(err.response?.status === 401 ? 'Invalid username or password.' : errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-wrap">
      <AuthSide />
      <div className="auth-form-side">
        <form className="auth-card fade-in" onSubmit={submit}>
          <h1>Welcome back</h1>
          <p className="sub">Sign in to report and track water issues.</p>

          <div className="field">
            <label>Username</label>
            <div className="input-icon">
              <User size={17} />
              <input className="input" autoFocus required value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="your username" />
            </div>
          </div>
          <div className="field">
            <label>Password</label>
            <div className="input-icon">
              <Lock size={17} />
              <input className="input" type={show ? 'text' : 'password'} required value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" />
              <button type="button" className="pw-toggle" onClick={() => setShow((s) => !s)}>
                {show ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>
          <button className="btn btn-primary btn-lg btn-block" disabled={busy}>
            {busy ? <span className="spinner sm" /> : 'Sign in'}
          </button>

          <div className="demo-box">
            <b>Try a demo account</b>
            <div className="demo-btns">
              {DEMO.map((d) => (
                <button key={d.u} type="button" className="btn btn-ghost btn-sm" disabled={busy}
                  onClick={() => { setForm({ username: d.u, password: d.p }); submit(null, { username: d.u, password: d.p }) }}>
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <p className="auth-switch">New to AquaWatch? <Link to="/register">Create an account</Link></p>
        </form>
      </div>
    </div>
  )
}
