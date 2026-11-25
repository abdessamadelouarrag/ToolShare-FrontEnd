import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Pagination, QueryState, SearchBox } from '../components/DataStates'
import { getMagasins } from '../services/catalogueApi'

export function Magasins() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const filters = {
    q: params.get('q') || undefined,
    page: params.get('page') || '1',
    limit: 9,
  }

  const query = useQuery({
    queryKey: ['magasins', 'list', filters],
    queryFn: ({ signal }) => getMagasins(filters, signal),
  })

  return (
    <>
      <div className="workspace-title">
        <div>
          <h1>Magasins</h1>
          <p>Retrouvez les magasins et leur catalogue.</p>
        </div>
        {user.role === 'ADMIN' && (
          <Link className="button button-primary" to="/magasins/nouveau">
            Ajouter un magasin
          </Link>
        )}
      </div>

      <div className="list-toolbar">
        <SearchBox placeholder="Nom, ville ou adresse" />
      </div>
      <QueryState query={query} />

      {query.isSuccess && (
        <>
          {query.data.data.length === 0 && (
            <div className="empty-state">
              <h2>Aucun magasin trouvé</h2>
              <p>Ajoutez un magasin ou essayez une autre recherche.</p>
            </div>
          )}

          <div className="catalogue-grid">
            {query.data.data.map(store => (
              <article className="catalogue-card" key={store._id}>
                <div className="card-top">
                  <span className="card-category">{store.site}</span>
                  {!store.actif && <span className="badge badge-grey">Désactivé</span>}
                </div>
                <h2><Link to={`/magasins/${store._id}`}>{store.nom}</Link></h2>
                <p>{store.adresse}</p>
                <Link className="card-link" to={`/magasins/${store._id}`}>
                  Voir le magasin
                </Link>
              </article>
            ))}
          </div>
          <Pagination pagination={query.data.pagination} />
        </>
      )}
    </>
  )
}
