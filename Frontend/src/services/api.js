import axios from "axios"

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
  headers:{
    "Content-Type" : "application/json"
  }
})

export const SESSION_KEY = 'toolshare.token'
export const SESSION_EXPIRED = 'toolshare:session-expired'

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(SESSION_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.config?.url !== '/auth/login') {
      sessionStorage.removeItem(SESSION_KEY)
      window.dispatchEvent(new Event(SESSION_EXPIRED))
    }
    return Promise.reject(error)
  },
)

export function apiError(error, fallback = 'Une erreur est survenue. Réessayez.') {
  return error.response?.data?.message_error || (error.code === 'ERR_NETWORK'
    ? 'Le serveur est indisponible. Vérifiez votre connexion et réessayez.'
    : fallback)
}

export default api
