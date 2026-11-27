import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { getRecentReservations } from '../services/catalogueApi'
import { QueryState } from './DataStates'

const statusLabels = {
  CONFIRMEE: 'Confirmée',
  EN_COURS: 'En cours',
  TERMINEE: 'Terminée',
  ANNULEE: 'Annulée',
}

export function ClientReservations() {
  const { user } = useAuth()
  const query = useQuery({
    queryKey: ['reservations', 'recent', user._id],
    queryFn: ({ signal }) => getRecentReservations(signal),
  })

  if (!query.isSuccess) {
    return <QueryState query={query} />
  }

  const reservations = query.data.data
  if (reservations.length === 0) {
    return (
      <div className="empty-state">
        <h3>Vous n’avez pas encore de réservation</h3>
        <p>Commencez par consulter les magasins et leur matériel.</p>
      </div>
    )
  }

  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr><th>Matériel</th><th>Début</th><th>Statut</th></tr>
        </thead>
        <tbody>
          {reservations.map(reservation => (
            <tr key={reservation._id}>
              <td>
                {reservation.materielId ? (
                  <Link to={`/materiels/${reservation.materielId._id}`}>
                    {reservation.materielId.nom}
                  </Link>
                ) : 'Matériel indisponible'}
              </td>
              <td>
                {new Date(reservation.dateDebut).toLocaleString('fr-FR', {
                  dateStyle: 'short',
                  timeStyle: 'short',
                })}
              </td>
              <td>{statusLabels[reservation.statut] || reservation.statut}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
