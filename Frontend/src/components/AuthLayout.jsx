import { Link } from 'react-router-dom'
import { useAuth, roleHome } from '../contexts/AuthContext'

export function AuthLayout({ children, wide = false }) {
  const { user } = useAuth()
  return (
    <div className="site-shell">
      <header className="site-header">
        <Link className="brand" to={user ? roleHome(user.role) : '/login'} aria-label="ToolShare, accueil">
          <span className="brand-mark" aria-hidden="true">ts</span>
          <span>ToolShare</span>
        </Link>
        <span className="header-caption">Réservation de matériel</span>
      </header>
      <main className={`auth-main${wide ? ' auth-main-wide' : ''}`}>{children}</main>
      <footer className="site-footer">ToolShare · Le matériel qu’il vous faut, quand il vous le faut.</footer>
    </div>
  )
}
