import api from './api'

// Les listes renvoient les données et la pagination.
export async function getMagasins(filters, signal) {
  const response = await api.get('/magasins', { params: filters, signal })
  return response.data
}

export async function getMagasin(id, signal) {
  const response = await api.get(`/magasins/${id}`, { signal })
  return response.data.data
}

// Charger toutes les pages pour la liste de choix des magasins actifs.
export async function getActiveStores(signal) {
  const stores = []
  let page = 1
  let totalPages = 1
  while (page <= totalPages) {
    const result = await getMagasins({ page, limit: 100 }, signal)
    const activeStores = result.data.filter(store => store.actif)
    stores.push(...activeStores)
    totalPages = result.pagination.totalPages
    page += 1
  }
  return stores
}

export async function saveMagasin(id, form) {
  let response
  if (id) {
    response = await api.patch(`/magasins/${id}`, form)
  } else {
    response = await api.post('/magasins', form)
  }
  return response.data.data
}

export async function getMateriels(filters, signal) {
  const response = await api.get('/materiels', { params: filters, signal })
  return response.data
}

export async function getMateriel(id, signal) {
  const response = await api.get(`/materiels/${id}`, { signal })
  return response.data.data
}

export async function saveMateriel(id, form) {
  let response
  if (id) {
    response = await api.patch(`/materiels/${id}`, form)
  } else {
    response = await api.post('/materiels', form)
  }
  return response.data.data
}

export async function getDisponibilite(id, period, signal) {
  const response = await api.get(`/materiels/${id}/disponibilite`, {
    params: period,
    signal,
  })
  return response.data.data
}

export async function getDashboard(signal) {
  const response = await api.get('/dashboard', { signal })
  return response.data.data
}

export async function getRecentReservations(signal) {
  const response = await api.get('/reservations', { params: { limit: 5 }, signal })
  return response.data
}
