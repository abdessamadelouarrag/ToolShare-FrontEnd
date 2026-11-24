import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth, loginDestination } from '../contexts/AuthContext'

export function RequireAuth({ roles }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <p className="page-loading" role="status">Vérification de la session…</p>
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/forbidden" replace />
  return <Outlet />
}

export function GuestOnly() {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <p className="page-loading" role="status">Vérification de la session…</p>
  return user ? <Navigate to={loginDestination(user.role, location.state?.from)} replace /> : <Outlet />
}
