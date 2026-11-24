import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthLayout } from '../components/AuthLayout'
import { FormField } from '../components/FormField'
import { loginDestination, useAuth } from '../contexts/AuthContext'
import api, { apiError } from '../services/api'

export function Login() {
  const { login, sessionMessage } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [firstUse, setFirstUse] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    api.get('/installation/status', { signal: controller.signal })
      .then(({ data }) => setFirstUse(!data.installe))
      .catch(() => {})
    return () => controller.abort()
  }, [])

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (!email.trim() || !password) { setError('Renseignez votre e-mail et votre mot de passe.'); return }
    setPending(true)
    try {
      const account = await login(email, password)
      // Return only to known routes; never use an arbitrary external redirect.
      navigate(loginDestination(account.role, location.state?.from), { replace: true })
    } catch (failure) {
      setError(apiError(failure, 'Connexion impossible. Réessayez.'))
    } finally { setPending(false) }
  }

  return (
    <AuthLayout>
      <div className="page-heading">
        <h1>Connexion</h1>
        <p>Retrouvez votre espace ToolShare.</p>
      </div>
      <section className="form-card" aria-label="Connexion à votre compte">
        {(location.state?.message || sessionMessage) && <p className="notice" role="status">{location.state?.message || sessionMessage}</p>}
        {error && <p className="notice notice-error" role="alert">{error}</p>}
        <form onSubmit={submit} aria-busy={pending}>
          <fieldset disabled={pending}>
            <FormField label="Adresse e-mail" name="email" type="email" autoComplete="username" required maxLength={254}
              placeholder="prenom.nom@entreprise.fr" value={email} onChange={e => setEmail(e.target.value)} />
            <FormField label="Mot de passe" name="motDePasse" type="password" autoComplete="current-password" required
              value={password} onChange={e => setPassword(e.target.value)} />
            <button className="button button-primary" type="submit">{pending ? 'Connexion en cours…' : 'Se connecter'}</button>
          </fieldset>
        </form>
      </section>
      <p className="below-card">Pas encore de compte ?<br />Contactez le responsable de votre magasin.</p>
      {firstUse && <p className="setup-link">Première utilisation ? <Link to="/setup">Configurer ToolShare</Link></p>}
    </AuthLayout>
  )
}
