import { useQuery } from '@tanstack/react-query'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { QueryState } from '../components/DataStates'
import { EquipmentCard } from '../components/EquipmentCard'
import { getMagasin, getMateriels } from '../services/catalogueApi'

export function MagasinDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const location = useLocation()

  const query = useQuery({
    queryKey: ['magasins', 'detail', id],
    queryFn: ({ signal }) => getMagasin(id, signal),
  })
  const equipmentQuery = useQuery({
    queryKey: ['materiels', 'store', id],
    queryFn: ({ signal }) => getMateriels({ magasinId: id, limit: 6 }, signal),
    enabled: query.isSuccess,
  })

  if (!query.isSuccess) {
    return <QueryState query={query} />
  }

  const store = query.data
  return (
    <>
      <Link className="back-link" to="/magasins">Tous les magasins</Link>
      {location.state?.notice && <p className="notice notice-success" role="status">{location.state.notice}</p>}
      <div className="workspace-title">
        <div><h1>{store.nom}</h1><p>{store.site}</p></div>
        {user.role === 'ADMIN' && (
          <Link className="button button-secondary" to={`/magasins/${id}/modifier`}>
            Modifier le magasin
          </Link>
        )}
      </div>

      <section className="detail-panel">
        <h2>Informations du magasin</h2>
        <dl className="detail-list">
          <div><dt>Adresse</dt><dd>{store.adresse}</dd></div>
          <div><dt>Site</dt><dd>{store.site}</dd></div>
          <div><dt>Statut</dt><dd>{store.actif ? 'Actif' : 'Désactivé'}</dd></div>
        </dl>
      </section>

      <section className="content-section">
        <div className="section-heading">
          <h2>Matériel du magasin</h2>
          <Link to={`/materiels?magasinId=${id}`}>Voir tout le matériel</Link>
        </div>
        <QueryState query={equipmentQuery} />
        {equipmentQuery.isSuccess && (
          <>
            {equipmentQuery.data.data.length === 0 && (
              <p className="data-message">Aucun matériel dans ce magasin pour le moment.</p>
            )}
            <div className="catalogue-grid">
              {equipmentQuery.data.data.map(equipment => (
                <EquipmentCard key={equipment._id} equipment={equipment} />
              ))}
            </div>
          </>
        )}
      </section>
    </>
  )
}
