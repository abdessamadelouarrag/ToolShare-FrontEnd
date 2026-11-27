import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { getDashboard } from '../services/catalogueApi'
import { QueryState } from './DataStates'

export function StaffOverview() {
  const { user } = useAuth()
  const query = useQuery({
    queryKey: ['dashboard', user._id],
    queryFn: ({ signal }) => getDashboard(signal),
  })

  if (!query.isSuccess) {
    return <QueryState query={query} />
  }

  const dashboard = query.data
  let lateReturnClass = 'stat-card'
  if (dashboard.retoursEnRetard > 0) {
    lateReturnClass += ' stat-warning'
  }

  return (
    <>
      <div className="stats-grid">
        <Link to="/magasins" className="stat-card">
          <span>Magasins</span>
          <strong>{dashboard.magasins}</strong>
        </Link>
        <Link to="/materiels" className="stat-card">
          <span>Matériels</span>
          <strong>{dashboard.materiels}</strong>
        </Link>
        <div className="stat-card">
          <span>Emprunts en cours</span>
          <strong>{dashboard.empruntsEnCours}</strong>
        </div>
        <div className={lateReturnClass}>
          <span>Retours en retard</span>
          <strong>{dashboard.retoursEnRetard}</strong>
        </div>
        {user.role === 'ADMIN' && (
          <div className="stat-card">
            <span>Utilisateurs</span>
            <strong>{dashboard.utilisateurs}</strong>
          </div>
        )}
      </div>

      <section className="detail-panel content-section">
        <h2>Réservations par statut</h2>
        <dl className="status-counts">
          <div><dt>Confirmées</dt><dd>{dashboard.reservations.CONFIRMEE}</dd></div>
          <div><dt>En cours</dt><dd>{dashboard.reservations.EN_COURS}</dd></div>
          <div><dt>Terminées</dt><dd>{dashboard.reservations.TERMINEE}</dd></div>
          <div><dt>Annulées</dt><dd>{dashboard.reservations.ANNULEE}</dd></div>
        </dl>
      </section>
    </>
  )
}
