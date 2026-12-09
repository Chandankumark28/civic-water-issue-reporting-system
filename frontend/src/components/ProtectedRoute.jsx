import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Loader from './Loader'

export default function ProtectedRoute({ children, staff = false }) {
  const { user, loading, isStaff } = useAuth()
  const location = useLocation()
  if (loading) return <Loader />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (staff && !isStaff) return <Navigate to="/" replace />
  return children
}
