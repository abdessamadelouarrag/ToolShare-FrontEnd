import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { roleHome, roleLabel, useAuth } from '../contexts/AuthContext'

export function AppLayout() {
  const { user, logout } = useAuth()
  const [pending, setPending] = useState(false)
  async function signOut() {
    setPending(true)
    await logout()
    setPending(false)
  }
  return <div className="site-shell">
    <header className="workspace-header">
      <Link className="brand" to={roleHome(user.role)} aria-label="ToolShare, accueil"><span className="brand-mark" aria-hidden="true">ts</span><span>ToolShare</span></Link>
      <nav className="workspace-nav" aria-label="Navigation principale">
        <NavLink to={roleHome(user.role)}>Accueil</NavLink>
        <NavLink to="/magasins">Magasins</NavLink>
        <NavLink to="/materiels">Matériel</NavLink>
        {['ADMIN', 'GESTIONNAIRE'].includes(user.role) && <Link to="/register">Créer un compte</Link>}
      </nav>
      <div className="workspace-session"><span>{user.prenom}<small>{roleLabel(user.role)}</small></span>
        <button className="text-button" onClick={signOut} disabled={pending}>{pending ? 'Déconnexion…' : 'Se déconnecter'}</button>
      </div>
    </header>
    <main className="workspace-main"><Outlet /></main>
    <footer className="site-footer">ToolShare · Réservation et gestion de matériel</footer>
  </div>
}
