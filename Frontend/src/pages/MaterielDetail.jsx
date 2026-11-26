import { useQuery } from '@tanstack/react-query'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { EquipmentStatus, QueryState } from '../components/DataStates'
import { Availability } from '../components/Availability'
import { getMateriel } from '../services/catalogueApi'

export function MaterielDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const location = useLocation()
  const canManage = user.role === 'ADMIN' || user.role === 'GESTIONNAIRE'

  const query = useQuery({
    queryKey: ['materiels', 'detail', id],
    queryFn: ({ signal }) => getMateriel(id, signal),
  })

  if (!query.isSuccess) {
    return <QueryState query={query} />
  }

  const equipment = query.data
  return (
    <>
      <Link className="back-link" to="/materiels">Tout le matériel</Link>
      {location.state?.notice && <p className="notice notice-success" role="status">{location.state.notice}</p>}
      <div className="workspace-title">
        <div>
          <span className="eyebrow">{equipment.categorie}</span>
          <h1>{equipment.nom}</h1>
          <p>{equipment.reference}</p>
        </div>
        {canManage && (
          <Link className="button button-secondary" to={`/materiels/${id}/modifier`}>
            Modifier le matériel
          </Link>
        )}
      </div>

      <div className="detail-columns">
        <section className="detail-panel">
          <h2>Informations du matériel</h2>
          <EquipmentStatus equipment={equipment} />
          <p className="equipment-description">{equipment.description || 'Aucune description renseignée.'}</p>
          <dl className="detail-list">
            <div><dt>Référence</dt><dd>{equipment.reference}</dd></div>
            <div><dt>Catégorie</dt><dd>{equipment.categorie}</dd></div>
            <div>
              <dt>Magasin</dt>
              <dd>
                {equipment.magasinId ? (
                  <Link to={`/magasins/${equipment.magasinId._id}`}>{equipment.magasinId.nom}</Link>
                ) : 'Non renseigné'}
              </dd>
            </div>
          </dl>
        </section>
        <Availability equipment={equipment} />
      </div>
    </>
  )
}
