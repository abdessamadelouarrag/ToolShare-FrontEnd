import { Link } from 'react-router-dom'
import { roleLabel, useAuth } from '../contexts/AuthContext'
import { StaffOverview } from '../components/StaffOverview'
import { ClientReservations } from '../components/ClientReservations'

export function Dashboard() {
  const { user } = useAuth()
  const isClient = user.role === 'UTILISATEUR'

  let introduction = 'Voici la vue d’ensemble de votre plateforme.'
  if (user.role === 'GESTIONNAIRE') {
    introduction = 'Suivez l’activité de votre magasin.'
  }
  if (isClient) {
    introduction = 'Retrouvez les magasins et le matériel dont vous avez besoin.'
  }

  return (
    <>
      <div className="workspace-title">
        <div>
          <span className="eyebrow">{roleLabel(user.role)}</span>
          <h1>Bonjour {user.prenom}.</h1>
          <p>{introduction}</p>
        </div>
      </div>

      {isClient ? (
        <section className="content-section">
          <h2>Mes dernières réservations</h2>
          <ClientReservations />
        </section>
      ) : (
        <StaffOverview />
      )}

      <div className="quick-links">
        <Link className="detail-panel" to="/magasins">
          <h2>Les magasins</h2>
          <p>Consultez les informations et le catalogue de chaque magasin.</p>
          <span>Voir les magasins</span>
        </Link>
        <Link className="detail-panel" to="/materiels">
          <h2>Le matériel</h2>
          <p>Recherchez un équipement et vérifiez sa disponibilité.</p>
          <span>Parcourir le catalogue</span>
        </Link>
      </div>
    </>
  )
}
