import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Pagination, QueryState, SearchBox } from '../components/DataStates'
import { EquipmentCard } from '../components/EquipmentCard'
import { getActiveStores, getMateriels } from '../services/catalogueApi'

export function Materiels() {
  const { user } = useAuth()
  const canManage = user.role === 'ADMIN' || user.role === 'GESTIONNAIRE'
  const [params, setParams] = useSearchParams()
  const filters = {
    q: params.get('q') || undefined,
    magasinId: params.get('magasinId') || undefined,
    categorie: params.get('categorie') || undefined,
    disponible: params.get('disponible') || undefined,
    page: params.get('page') || '1',
    limit: 9,
  }

  const query = useQuery({
    queryKey: ['materiels', 'list', filters],
    queryFn: ({ signal }) => getMateriels(filters, signal),
  })
  const stores = useQuery({
    queryKey: ['magasins', 'options'],
    queryFn: ({ signal }) => getActiveStores(signal),
  })

  function changeFilter(name, value) {
    const next = new URLSearchParams(params)
    next.delete('page')
    if (value) {
      next.set(name, value)
    } else {
      next.delete(name)
    }
    setParams(next)
  }

  // Un magasin désactivé peut encore être consulté par l'administrateur.
  const storeOptions = stores.data || []
  const selectedStoreExists = storeOptions.some(store => store._id === filters.magasinId)

  return (
    <>
      <div className="workspace-title">
        <div>
          <h1>Matériel</h1>
          <p>Consultez le catalogue de matériel professionnel.</p>
        </div>
        {canManage && (
          <Link className="button button-primary" to="/materiels/nouveau">
            Ajouter du matériel
          </Link>
        )}
      </div>

      <div className="list-toolbar">
        <SearchBox placeholder="Nom, référence ou catégorie" />
        <div className="catalogue-filters">
          <div className="form-field">
            <label htmlFor="store-filter">Magasin</label>
            <div className="select-wrap">
              <select id="store-filter" value={filters.magasinId || ''}
                disabled={!stores.isSuccess}
                onChange={event => changeFilter('magasinId', event.target.value)}>
                <option value="">{user.role === 'GESTIONNAIRE' ? 'Mon magasin' : 'Tous les magasins'}</option>
                {storeOptions.map(store => <option key={store._id} value={store._id}>{store.nom}</option>)}
                {filters.magasinId && !selectedStoreExists && (
                  <option value={filters.magasinId}>Magasin sélectionné</option>
                )}
              </select>
            </div>
          </div>
          <div className="form-field">
            <label htmlFor="available-filter">Disponibilité</label>
            <div className="select-wrap">
              <select id="available-filter" value={filters.disponible || ''}
                onChange={event => changeFilter('disponible', event.target.value)}>
                <option value="">Tout le matériel</option>
                <option value="true">Disponible</option>
                <option value="false">Indisponible</option>
              </select>
            </div>
          </div>
          {params.toString() && (
            <button className="text-button" onClick={() => setParams({})}>Réinitialiser les filtres</button>
          )}
        </div>
        {stores.isError && <QueryState query={stores} />}
      </div>

      <QueryState query={query} />
      {query.isSuccess && (
        <>
          {query.data.data.length === 0 && (
            <div className="empty-state">
              <h2>Aucun matériel trouvé</h2>
              <p>Essayez une autre recherche ou retirez un filtre.</p>
            </div>
          )}
          <div className="catalogue-grid">
            {query.data.data.map(equipment => <EquipmentCard key={equipment._id} equipment={equipment} />)}
          </div>
          <Pagination pagination={query.data.pagination} />
        </>
      )}
    </>
  )
}
