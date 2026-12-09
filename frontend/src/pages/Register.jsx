import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { errorMessage, fieldErrors } from '../api/client'
import { AuthSide } from './Login'

const INITIAL = { first_name: '', last_name: '', username: '', email: '', phone: '', ward: '', password: '', password2: '' }

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState(INITIAL)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (form.password !== form.password2) { setErrors({ password2: 'Passwords do not match.' }); return }
    setBusy(true); setErrors({})
    try {
      await register(form)
      toast.success('Account created — welcome to AquaWatch!')
      navigate('/report')
    } catch (err) {
      setErrors(fieldErrors(err))
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const F = ({ name, label, type = 'text', placeholder, required = true }) => (
    <div className="field">
      <label>{label}</label>
      <input className={`input ${errors[name] ? 'has-error' : ''}`} type={type} required={required}
        value={form[name]} onChange={set(name)} placeholder={placeholder} />
      {errors[name] && <span className="error">{errors[name]}</span>}
    </div>
  )

  return (
    <div className="auth-wrap">
      <AuthSide />
      <div className="auth-form-side">
        <form className="auth-card fade-in" onSubmit={submit} style={{ maxWidth: 500 }}>
          <h1>Create your account</h1>
          <p className="sub">It's free and takes less than a minute.</p>
          <div className="grid-2">
            {F({ name: 'first_name', label: 'First name', placeholder: 'Arjun' })}
            {F({ name: 'last_name', label: 'Last name', placeholder: 'Sharma', required: false })}
          </div>
          <div className="grid-2">
            {F({ name: 'username', label: 'Username', placeholder: 'arjun_s' })}
            {F({ name: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com' })}
          </div>
          <div className="grid-2">
            {F({ name: 'phone', label: 'Phone (optional)', placeholder: '98xxxxxxxx', required: false })}
            {F({ name: 'ward', label: 'Ward / Area (optional)', placeholder: 'Koramangala', required: false })}
          </div>
          <div className="grid-2">
            {F({ name: 'password', label: 'Password', type: 'password', placeholder: 'min. 6 characters' })}
            {F({ name: 'password2', label: 'Confirm password', type: 'password', placeholder: 'repeat password' })}
          </div>
          <button className="btn btn-primary btn-lg btn-block" disabled={busy}>
            {busy ? <span className="spinner sm" /> : 'Create account'}
          </button>
          <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
        </form>
      </div>
    </div>
  )
}
