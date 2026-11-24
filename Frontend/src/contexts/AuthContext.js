import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

export function useAuth() {
  return useContext(AuthContext)
}

export const roleHome = (role) => ({ ADMIN: '/admin', GESTIONNAIRE: '/manager', UTILISATEUR: '/client' })[role] || '/forbidden'
export const roleLabel = (role) => ({ ADMIN: 'Administrateur', GESTIONNAIRE: 'Manager', UTILISATEUR: 'Client' })[role] || role

export function loginDestination(role, from) {
  const catalogue = typeof from === 'string' && /^\/(magasins|materiels)(\/[^/?#]+)?(\/modifier)?$/.test(from)
  return catalogue || ['/register', '/dashboard', roleHome(role)].includes(from) ? from : roleHome(role)
}
