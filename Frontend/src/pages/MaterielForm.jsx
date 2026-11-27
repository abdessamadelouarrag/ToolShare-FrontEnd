import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { FormField } from '../components/FormField'
import { QueryState } from '../components/DataStates'
import { getActiveStores, getMateriel, saveMateriel } from '../services/catalogueApi'
import { apiError } from '../services/api'

const emptyForm = {
  reference: '', nom: '', categorie: '', description: '',
  magasinId: '', actif: true, disponible: true,
}

export function MaterielForm() {
  const { id } = useParams()
  const query = useQuery({
    queryKey: ['materiels', 'detail', id],
    queryFn: ({ signal }) => getMateriel(id, signal),
    enabled: Boolean(id),
  })

  if (id && !query.isSuccess) {
    return <QueryState query={query} />
  }
  return <MaterielEditor key={id || 'new'} id={id} initial={query.data || emptyForm} />
}

function MaterielEditor({ id, initial }) {
  const { user } = useAuth()
  const [form, setForm] = useState({
    reference: initial.reference,
    nom: initial.nom,
    categorie: initial.categorie,
    description: initial.description,
    magasinId: initial.magasinId?._id || initial.magasinId,
    actif: initial.actif,
    disponible: initial.disponible,
  })
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const cache = useQueryClient()
  const backPath = id ? `/materiels/${id}` : '/materiels'

  const stores = useQuery({
    queryKey: ['magasins', 'options'],
    queryFn: ({ signal }) => getActiveStores(signal),
    enabled: !id,
  })

  const mutation = useMutation({
    mutationFn: body => saveMateriel(id, body),
    onSuccess: async equipment => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: ['materiels'] }),
        cache.invalidateQueries({ queryKey: ['dashboard'] }),
        cache.invalidateQueries({ queryKey: ['disponibilite'] }),
      ])
      navigate(`/materiels/${equipment._id}`, {
        replace: true,
        state: { notice: id ? 'Le matériel a été modifié.' : 'Le matériel a été ajouté.' },
      })
    },
    onError: failure => setError(apiError(failure)),
  })

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  function submit(event) {
    event.preventDefault()
    setError('')
    if (!form.reference.trim() || !form.nom.trim() || !form.categorie.trim() || (!id && !form.magasinId)) {
      setError('Renseignez la référence, le nom, la catégorie et le magasin.')
      return
    }

    const body = {
      reference: form.reference.trim(),
      nom: form.nom.trim(),
      categorie: form.categorie.trim(),
      description: form.description.trim(),
      actif: form.actif,
      disponible: form.disponible,
    }
    // Le backend autorise le choix du magasin uniquement à la création.
    if (!id) body.magasinId = form.magasinId
    mutation.mutate(body)
  }

  if (!id && !stores.isSuccess) {
    return <QueryState query={stores} />
  }
  if (!id && stores.data.length === 0) {
    return (
      <div className="empty-state">
        <h2>Aucun magasin actif</h2>
        <p>Un magasin actif est nécessaire avant d’ajouter du matériel.</p>
        {user.role === 'ADMIN' && <Link className="button button-primary" to="/magasins/nouveau">Ajouter un magasin</Link>}
      </div>
    )
  }

  return (
    <div className="editor-page">
      <Link className="back-link" to={backPath}>Retour au matériel</Link>
      <div className="page-heading">
        <h1>{id ? 'Modifier le matériel' : 'Ajouter du matériel'}</h1>
        <p>Chaque matériel appartient à un seul magasin.</p>
      </div>
      <section className="form-card">
        {error && <p className="notice notice-error" role="alert">{error}</p>}
        <form onSubmit={submit} aria-busy={mutation.isPending}>
          <fieldset disabled={mutation.isPending}>
            <FormField label="Nom du matériel" name="nom" required maxLength={200} value={form.nom} onChange={change} />
            <div className="form-row">
              <FormField label="Référence" name="reference" required maxLength={200} value={form.reference} onChange={change} />
              <FormField label="Catégorie" name="categorie" required maxLength={200} value={form.categorie} onChange={change} />
            </div>
            <div className="form-field">
              <label htmlFor="description">Description</label>
              <textarea id="description" name="description" rows={4} maxLength={2000} value={form.description} onChange={change} />
            </div>

            {id ? <p className="account-note">Magasin : {initial.magasinId?.nom || 'Non renseigné'}</p> : (
              <div className="form-field">
                <label htmlFor="magasinId">Magasin</label>
                <div className="select-wrap">
                  <select id="magasinId" name="magasinId" value={form.magasinId} onChange={change} required>
                    <option value="">Choisir un magasin</option>
                    {stores.data.map(store => <option key={store._id} value={store._id}>{store.nom} — {store.site}</option>)}
                  </select>
                </div>
              </div>
            )}

            <label className="checkbox-field">
              <input type="checkbox" checked={form.actif} onChange={event => setForm({ ...form, actif: event.target.checked })} />
              Matériel actif
            </label>
            <label className="checkbox-field">
              <input type="checkbox" checked={form.disponible} onChange={event => setForm({ ...form, disponible: event.target.checked })} />
              Disponible à la réservation
            </label>
            {id && <p className="field-hint form-help">Un matériel ayant des réservations actives ne peut pas être désactivé manuellement.</p>}
            <div className="form-actions">
              <button className="button button-primary" type="submit">{mutation.isPending ? 'Enregistrement…' : 'Enregistrer'}</button>
              <button className="button button-secondary" type="button" onClick={() => navigate(backPath)}>Annuler</button>
            </div>
          </fieldset>
        </form>
      </section>
    </div>
  )
}
