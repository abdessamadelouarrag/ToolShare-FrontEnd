import { Navigate } from 'react-router-dom'
import { roleHome, useAuth } from '../contexts/AuthContext'

export function Home() {
  const { user, loading } = useAuth()

  if (loading) {
    return <p className="page-loading" role="status">Vérification de la session…</p>
  }
  if (!user) {
    return <Navigate to="/login" replace />
  }
  return <Navigate to={roleHome(user.role)} replace />
}
