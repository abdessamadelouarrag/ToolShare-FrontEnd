import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { FormField } from '../components/FormField'
import { QueryState } from '../components/DataStates'
import { getMagasin, saveMagasin } from '../services/catalogueApi'
import { apiError } from '../services/api'

export function MagasinForm() {
  const { id } = useParams()
  const query = useQuery({
    queryKey: ['magasins', 'detail', id],
    queryFn: ({ signal }) => getMagasin(id, signal),
    enabled: Boolean(id),
  })

  if (id && !query.isSuccess) {
    return <QueryState query={query} />
  }

  const initial = query.data || { nom: '', site: '', adresse: '', actif: true }
  // Monter le formulaire après le chargement pour préremplir ses champs.
  return <MagasinEditor key={id || 'new'} id={id} initial={initial} />
}

function MagasinEditor({ id, initial }) {
  const [form, setForm] = useState({ nom: initial.nom, site: initial.site, adresse: initial.adresse, actif: initial.actif })
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const cache = useQueryClient()
  const backPath = id ? `/magasins/${id}` : '/magasins'

  const mutation = useMutation({
    mutationFn: body => saveMagasin(id, body),
    onSuccess: async store => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: ['magasins'] }),
        cache.invalidateQueries({ queryKey: ['materiels'] }),
        cache.invalidateQueries({ queryKey: ['dashboard'] }),
      ])
      navigate(`/magasins/${store._id}`, {
        replace: true,
        state: { notice: id ? 'Le magasin a été modifié.' : 'Le magasin a été créé.' },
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
    if (!form.nom.trim() || !form.site.trim() || !form.adresse.trim()) {
      setError('Renseignez le nom, le site et l’adresse.')
      return
    }
    mutation.mutate({ nom: form.nom.trim(), site: form.site.trim(), adresse: form.adresse.trim(), actif: form.actif })
  }

  return (
    <div className="editor-page">
      <Link className="back-link" to={backPath}>Retour aux magasins</Link>
      <div className="page-heading">
        <h1>{id ? 'Modifier le magasin' : 'Ajouter un magasin'}</h1>
        <p>Renseignez les informations de votre magasin.</p>
      </div>
      <section className="form-card">
        {error && <p className="notice notice-error" role="alert">{error}</p>}
        <form onSubmit={submit} aria-busy={mutation.isPending}>
          <fieldset disabled={mutation.isPending}>
            <FormField label="Nom du magasin" name="nom" required maxLength={500} value={form.nom} onChange={change} />
            <FormField label="Ville ou site" name="site" required maxLength={500} value={form.site} onChange={change} />
            <FormField label="Adresse" name="adresse" required maxLength={500} value={form.adresse} onChange={change} />
            <label className="checkbox-field">
              <input type="checkbox" checked={form.actif} onChange={event => setForm({ ...form, actif: event.target.checked })} />
              Magasin actif
            </label>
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
