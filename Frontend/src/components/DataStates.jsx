import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { apiError } from '../services/api'
import { roleHome, useAuth } from '../contexts/AuthContext'

export function QueryState({ query }) {
  const { user } = useAuth()
  if (query.isPending) return <p className="data-message" role="status">Chargement…</p>
  if (!query.isError) return null
  const status = query.error.response?.status
  return <div className="notice notice-error" role="alert">
    <p>{status === 404 ? 'Cet élément est introuvable ou vous n’y avez pas accès.' : apiError(query.error)}</p>
    {[401, 403, 404].includes(status)
      ? <Link to={roleHome(user?.role)}>Retour à mon espace</Link>
      : <button className="text-button" onClick={() => query.refetch()}>Réessayer</button>}
  </div>
}

export function SearchBox({ placeholder }) {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') || ''
  const [draft, setDraft] = useState(query)
  useEffect(() => setDraft(query), [query])
  function submit(event) {
    event.preventDefault()
    const next = new URLSearchParams(params)
    next.delete('page')
    if (draft.trim()) next.set('q', draft.trim())
    else next.delete('q')
    setParams(next)
  }
  return <form className="search-box" onSubmit={submit} role="search">
    <label className="sr-only" htmlFor="catalogue-search">Rechercher</label>
    <input id="catalogue-search" type="search" maxLength={100} placeholder={placeholder} value={draft} onChange={event => setDraft(event.target.value)} />
    <button className="button button-secondary" type="submit">Rechercher</button>
  </form>
}

export function Pagination({ pagination }) {
  const [params, setParams] = useSearchParams()
  if (!pagination) return null
  function go(page) {
    const next = new URLSearchParams(params)
    next.set('page', String(page))
    setParams(next)
  }
  return <div className="pagination">
    <p>{pagination.total} résultat{pagination.total > 1 ? 's' : ''}</p>
    {pagination.totalPages > 1 && <nav aria-label="Pagination">
      <button className="button button-secondary" disabled={pagination.page <= 1} onClick={() => go(pagination.page - 1)}>Précédent</button>
      <span>Page {pagination.page} sur {pagination.totalPages}</span>
      <button className="button button-secondary" disabled={pagination.page >= pagination.totalPages} onClick={() => go(pagination.page + 1)}>Suivant</button>
    </nav>}
  </div>
}

export function EquipmentStatus({ equipment }) {
  return <span className={`badge ${equipment.actif && equipment.disponible ? 'badge-green' : 'badge-grey'}`}>
    {!equipment.actif ? 'Désactivé' : equipment.disponible ? 'Disponible' : 'Indisponible'}
  </span>
}
