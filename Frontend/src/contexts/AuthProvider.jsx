import { useEffect, useState } from 'react'
import { AuthContext } from './AuthContext'
import api, { SESSION_EXPIRED, SESSION_KEY, apiError } from '../services/api'
import { queryClient } from '../services/queryClient'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(Boolean(sessionStorage.getItem(SESSION_KEY)))
  const [sessionMessage, setSessionMessage] = useState('')

  useEffect(() => {
    const expire = () => {
      queryClient.clear()
      setUser(null)
      setSessionMessage('Votre session a expiré. Connectez-vous à nouveau.')
    }
    window.addEventListener(SESSION_EXPIRED, expire)
    return () => window.removeEventListener(SESSION_EXPIRED, expire)
  }, [])

  useEffect(() => {
    if (!sessionStorage.getItem(SESSION_KEY)) return
    const controller = new AbortController()
    api.get('/profile/infos', { signal: controller.signal })
      .then(({ data }) => setUser(data.user))
      .catch((error) => {
        if (controller.signal.aborted) return
        sessionStorage.removeItem(SESSION_KEY)
        setSessionMessage(error.response?.status === 401
          ? 'Votre session a expiré. Connectez-vous à nouveau.'
          : apiError(error, 'Impossible de vérifier votre session. Reconnectez-vous.'))
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [])

  async function login(email, motDePasse) {
    const { data } = await api.post('/auth/login', { email: email.trim().toLowerCase(), motDePasse })
    queryClient.clear()
    sessionStorage.setItem(SESSION_KEY, data.token)
    setUser(data.user)
    setSessionMessage('')
    return data.user
  }

  async function logout() {
    try {
      await api.post('/auth/logout')
    } catch {
      // Always allow the user to clear this browser's session, even when offline.
    } finally {
      queryClient.clear()
      sessionStorage.removeItem(SESSION_KEY)
      setUser(null)
      setSessionMessage('')
    }
  }

  return <AuthContext.Provider value={{ user, loading, login, logout, sessionMessage }}>{children}</AuthContext.Provider>
}
