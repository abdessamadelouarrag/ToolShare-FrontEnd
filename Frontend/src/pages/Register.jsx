import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AuthLayout } from '../components/AuthLayout'
import { FormField } from '../components/FormField'
import { roleHome, useAuth } from '../contexts/AuthContext'
import api, { apiError } from '../services/api'

const emptyForm = { prenom: '', nom: '', email: '', motDePasse: '', confirmation: '', role: 'UTILISATEUR', magasinId: '' }

export function Register({ setup = false }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [pending, setPending] = useState(false)
  const [installation, setInstallation] = useState({ loading: setup, installed: false, error: '' })
  const [installationAttempt, setInstallationAttempt] = useState(0)
  const [stores, setStores] = useState({ loading: false, data: [], error: '' })
  const [storeAttempt, setStoreAttempt] = useState(0)
  const manager = !setup && user?.role === 'ADMIN' && form.role === 'GESTIONNAIRE'

  useEffect(() => {
    if (!setup) return
    const controller = new AbortController()
    setInstallation({ loading: true, installed: false, error: '' })
    api.get('/installation/status', { signal: controller.signal })
      .then(({ data }) => setInstallation({ loading: false, installed: data.installe, error: '' }))
      .catch(failure => {
        if (!controller.signal.aborted) setInstallation({ loading: false, installed: false, error: apiError(failure) })
      })
    return () => controller.abort()
  }, [setup, installationAttempt])

  useEffect(() => {
    if (!manager) return
    const controller = new AbortController()
    setStores({ loading: true, data: [], error: '' })
    async function loadStores() {
      const data = []
      let page = 1
      let totalPages = 1
      do {
        const response = await api.get('/magasins', { params: { page, limit: 100 }, signal: controller.signal })
        data.push(...response.data.data.filter(store => store.actif))
        totalPages = response.data.pagination.totalPages
        page += 1
      } while (page <= totalPages)
      if (!controller.signal.aborted) setStores({ loading: false, data, error: '' })
    }
    loadStores().catch(failure => {
      if (!controller.signal.aborted) setStores({ loading: false, data: [], error: apiError(failure, 'Impossible de charger les magasins.') })
    })
    return () => controller.abort()
  }, [manager, storeAttempt])

  function change(event) {
    const { name, value } = event.target
    setForm(current => ({ ...current, [name]: value, ...(name === 'role' ? { magasinId: '' } : {}) }))
    setErrors(current => ({ ...current, [name]: '', ...(name === 'motDePasse' ? { confirmation: '' } : {}) }))
    setSuccess('')
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    const invalid = {}
    if (!form.prenom.trim()) invalid.prenom = 'Renseignez le prénom.'
    if (!form.nom.trim()) invalid.nom = 'Renseignez le nom.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) invalid.email = 'Renseignez une adresse e-mail valide.'
    if (form.motDePasse.length < 8) invalid.motDePasse = 'Utilisez au moins 8 caractères.'
    else if (new TextEncoder().encode(form.motDePasse).length > 72) invalid.motDePasse = 'Le mot de passe dépasse la limite de 72 octets.'
    if (form.motDePasse !== form.confirmation) invalid.confirmation = 'Les mots de passe ne correspondent pas.'
    if (manager && !form.magasinId) invalid.magasinId = 'Choisissez un magasin.'
    setErrors(invalid)
    if (Object.keys(invalid).length) {
      document.getElementById(Object.keys(invalid)[0])?.focus()
      return
    }
    setPending(true)
    try {
      const body = {
        prenom: form.prenom.trim(), nom: form.nom.trim(), email: form.email.trim().toLowerCase(), motDePasse: form.motDePasse,
        ...(!setup ? { role: user.role === 'ADMIN' ? form.role : 'UTILISATEUR' } : {}),
        ...(manager ? { magasinId: form.magasinId } : {}),
      }
      await api.post(setup ? '/installation' : '/auth/register', body)
      if (setup) {
        navigate('/login', { replace: true, state: { message: 'Votre compte administrateur est créé. Vous pouvez vous connecter.' } })
      } else {
        setSuccess(`Le compte de ${body.prenom} ${body.nom} (${body.email}) a été créé.`)
        setForm(emptyForm)
      }
    } catch (failure) { setError(apiError(failure, 'Impossible de créer ce compte. Réessayez.')) }
    finally { setPending(false) }
  }

  if (setup && installation.installed) return <Navigate to="/login" replace state={{ message: 'ToolShare est déjà configuré. Connectez-vous avec votre compte.' }} />

  return (
    <AuthLayout wide>
      {!setup && <Link className="back-link" to={roleHome(user.role)}>Retour à mon espace</Link>}
      <div className="page-heading">
        <h1>{setup ? 'Configurer ToolShare' : 'Créer un compte'}</h1>
        <p>{setup ? 'Créez le premier compte administrateur.' : 'Ajoutez une personne à votre équipe.'}</p>
      </div>
      <section className="form-card" aria-label={setup ? 'Premier compte administrateur' : 'Nouveau compte'}>
        {setup && installation.loading ? <p role="status">Vérification de la configuration…</p>
          : setup && installation.error ? <div role="alert"><p className="notice notice-error">{installation.error}</p><button className="button button-secondary" onClick={() => setInstallationAttempt(value => value + 1)}>Réessayer</button></div>
          : <>
            {error && <p className="notice notice-error" role="alert">{error}</p>}
            {success && <p className="notice notice-success" role="status">{success}</p>}
            <form onSubmit={submit} aria-busy={pending}>
              <fieldset disabled={pending}>
                <div className="form-row">
                  <FormField label="Prénom" name="prenom" autoComplete="given-name" required maxLength={100} value={form.prenom} onChange={change} error={errors.prenom} />
                  <FormField label="Nom" name="nom" autoComplete="family-name" required maxLength={100} value={form.nom} onChange={change} error={errors.nom} />
                </div>
                <FormField label="Adresse e-mail" name="email" type="email" autoComplete="email" required maxLength={254}
                  placeholder="prenom.nom@entreprise.fr" value={form.email} onChange={change} error={errors.email} />
                <FormField label="Mot de passe" name="motDePasse" type="password" autoComplete="new-password" required minLength={8}
                  value={form.motDePasse} onChange={change} error={errors.motDePasse} hint="8 caractères minimum." />
                <FormField label="Confirmer le mot de passe" name="confirmation" type="password" autoComplete="new-password" required
                  value={form.confirmation} onChange={change} error={errors.confirmation} />
                {!setup && user.role === 'ADMIN' && <div className="form-field">
                  <label htmlFor="role">Type de compte</label>
                  <div className="select-wrap"><select id="role" name="role" value={form.role} onChange={change}>
                    <option value="UTILISATEUR">Client</option><option value="GESTIONNAIRE">Manager</option>
                  </select></div>
                </div>}
                {manager && <div className="form-field">
                  <label htmlFor="magasinId">Magasin</label>
                  <div className="select-wrap"><select id="magasinId" name="magasinId" value={form.magasinId} onChange={change} required
                    disabled={stores.loading || !stores.data.length} aria-invalid={errors.magasinId ? true : undefined}
                    aria-describedby={errors.magasinId ? 'magasinId-help' : undefined}>
                    <option value="">{stores.loading ? 'Chargement des magasins…' : 'Choisir un magasin'}</option>
                    {stores.data.map(store => <option key={store._id} value={store._id}>{store.nom} — {store.site}</option>)}
                  </select></div>
                  {errors.magasinId && <p className="field-error" id="magasinId-help">{errors.magasinId}</p>}
                  {stores.error && <div role="alert"><p className="field-error">{stores.error}</p><button className="text-button" type="button" onClick={() => setStoreAttempt(value => value + 1)}>Réessayer</button></div>}
                  {!stores.loading && !stores.error && !stores.data.length && <p className="field-hint">Aucun magasin actif. Créez un magasin avant d’ajouter un manager.</p>}
                </div>}
                {!setup && user.role === 'GESTIONNAIRE' && <p className="account-note">Ce compte aura le rôle Client.</p>}
                <button className="button button-primary" type="submit" disabled={manager && (stores.loading || !stores.data.length || Boolean(stores.error))}>
                  {pending ? 'Création en cours…' : setup ? 'Créer le compte administrateur' : 'Créer le compte'}
                </button>
              </fieldset>
            </form>
          </>}
      </section>
      <p className="below-card">{setup ? <>Déjà un compte ? <Link to="/login">Se connecter</Link></>
        : 'Le nouveau compte pourra se connecter avec les identifiants renseignés.'}</p>
    </AuthLayout>
  )
}
