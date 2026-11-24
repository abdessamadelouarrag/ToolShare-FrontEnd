import { Link } from 'react-router-dom'
import { AuthLayout } from '../components/AuthLayout'
import { roleHome, useAuth } from '../contexts/AuthContext'

export function StatusPage({ forbidden = false }) {
  const { user } = useAuth()
  return <AuthLayout>
    <div className="page-heading">
      <h1>{forbidden ? 'Accès refusé' : 'Page introuvable'}</h1>
      <p>{forbidden ? 'Votre compte ne permet pas d’accéder à cette page.' : 'Cette page n’existe pas ou a été déplacée.'}</p>
    </div>
    <Link className="button button-primary" to={user ? roleHome(user.role) : '/login'}>{user ? 'Retour à mon espace' : 'Se connecter'}</Link>
  </AuthLayout>
}
