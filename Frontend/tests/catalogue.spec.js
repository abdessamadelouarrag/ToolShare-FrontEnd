import { test, expect } from '@playwright/test'

const storeId = '507f1f77bcf86cd799439012'
const equipmentId = '507f1f77bcf86cd799439013'
const store = { _id: storeId, nom: 'Magasin central', site: 'Safi', adresse: '12 rue de la Gare', actif: true }
const equipment = { _id: equipmentId, reference: 'PER-001', nom: 'Perceuse', categorie: 'Perçage', description: 'Perceuse professionnelle.', actif: true, disponible: true, magasinId: store }
const reply = (route, json, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(json) })
const list = (data, page = 1, limit = 9, total = data.length) => ({ data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } })

async function session(page, role = 'ADMIN') {
  await page.addInitScript(() => sessionStorage.setItem('toolshare.token', 'catalogue-token'))
  const user = { _id: '507f1f77bcf86cd799439011', prenom: 'Sara', nom: 'Amrani', email: 'sara@example.com', role, magasinId: role === 'GESTIONNAIRE' ? storeId : null }
  await page.route('**/api/profile/infos', route => reply(route, { user }))
  await page.route('**/api/dashboard', route => reply(route, { data: {
    magasins: 1, materiels: 7, utilisateurs: 3, empruntsEnCours: 2, retoursEnRetard: 1,
    reservations: { CONFIRMEE: 4, EN_COURS: 2, TERMINEE: 8, ANNULEE: 1 },
  } }))
  await page.route('**/api/magasins?*', route => reply(route, list([store])))
  await page.route(`**/api/magasins/${storeId}`, route => reply(route, { data: store }))
  await page.route('**/api/materiels?*', route => reply(route, list([equipment])))
  await page.route(`**/api/materiels/${equipmentId}`, route => reply(route, { data: equipment }))
  return user
}

test('dashboard displays API counts and navigation on desktop and mobile', async ({ page }, testInfo) => {
  await session(page)
  await page.goto('/admin')
  await expect(page.getByRole('link', { name: 'Matériels 7', exact: true })).toBeVisible()
  await expect(page.locator('.stat-warning')).toContainText('Retours en retard1')
  await expect(page.getByRole('term').filter({ hasText: 'Confirmées' })).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('dashboard-desktop.png'), fullPage: true })
  await page.setViewportSize({ width: 375, height: 812 })
  await expect(page.getByRole('navigation', { name: 'Navigation principale' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.screenshot({ path: testInfo.outputPath('dashboard-mobile.png'), fullPage: true })
})

test('admin creates a store and sees it in the refreshed list', async ({ page }) => {
  await session(page)
  let saved
  await page.route('**/api/magasins?*', route => reply(route, list(saved ? [saved] : [])))
  await page.route('**/api/magasins', route => {
    saved = { _id: storeId, ...route.request().postDataJSON() }
    return reply(route, { data: saved }, 201)
  })
  await page.route(`**/api/magasins/${storeId}`, route => reply(route, { data: saved }))
  await page.goto('/magasins')
  await expect(page.getByRole('heading', { name: 'Aucun magasin trouvé' })).toBeVisible()
  await page.getByRole('link', { name: 'Ajouter un magasin', exact: true }).click()
  await page.getByLabel('Nom du magasin').fill('Atelier Sud')
  await page.getByLabel('Ville ou site').fill('Marrakech')
  await page.getByLabel('Adresse', { exact: true }).fill('8 avenue Hassan II')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page).toHaveURL(`/magasins/${storeId}`)
  await expect(page.getByRole('heading', { name: 'Atelier Sud', exact: true })).toBeVisible()
  await expect(page.getByRole('status')).toContainText('Le magasin a été créé.')
  await page.getByRole('link', { name: 'Tous les magasins', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Atelier Sud', exact: true })).toBeVisible()
  expect(saved.actif).toBe(true)
})

test('admin can edit a store and API validation preserves form inputs', async ({ page }) => {
  await session(page)
  let fail = true
  let saved = { ...store }
  await page.route(`**/api/magasins/${storeId}`, route => {
    if (route.request().method() !== 'PATCH') return reply(route, { data: saved })
    if (fail) return reply(route, { message_error: 'Adresse invalide.' }, 400)
    saved = { ...saved, ...route.request().postDataJSON() }
    return reply(route, { data: saved })
  })
  await page.goto(`/magasins/${storeId}/modifier`)
  await page.getByLabel('Nom du magasin').fill('Magasin rénové')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByRole('alert')).toContainText('Adresse invalide.')
  await expect(page.getByLabel('Nom du magasin')).toHaveValue('Magasin rénové')
  fail = false
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByRole('heading', { name: 'Magasin rénové', exact: true })).toBeVisible()
})

test('catalogue search, store filtering and pagination use URL parameters', async ({ page }) => {
  await session(page, 'UTILISATEUR')
  await page.route('**/api/materiels?*', route => {
    const params = new URL(route.request().url()).searchParams
    const pageNumber = Number(params.get('page') || 1)
    const item = params.get('q') ? { ...equipment, nom: 'Perceuse trouvée' } : pageNumber === 2 ? { ...equipment, nom: 'Scie' } : equipment
    return reply(route, list([item], pageNumber, 9, params.get('q') ? 1 : 10))
  })
  await page.goto('/materiels')
  await page.getByRole('button', { name: 'Suivant', exact: true }).click()
  await expect(page).toHaveURL(/page=2/)
  await expect(page.getByRole('heading', { name: 'Scie', exact: true })).toBeVisible()
  await page.getByLabel('Rechercher', { exact: true }).fill('perceuse')
  await page.getByRole('button', { name: 'Rechercher', exact: true }).click()
  await expect(page).toHaveURL(/q=perceuse/)
  await expect(page).not.toHaveURL(/page=2/)
  await expect(page.getByRole('heading', { name: 'Perceuse trouvée', exact: true })).toBeVisible()
  await page.getByLabel('Magasin', { exact: true }).selectOption(storeId)
  await expect(page).toHaveURL(new RegExp(`magasinId=${storeId}`))
  await page.getByLabel('Disponibilité', { exact: true }).selectOption('false')
  await expect(page).toHaveURL(/disponible=false/)
  await expect(page.getByRole('link', { name: 'Ajouter du matériel', exact: true })).toHaveCount(0)
})

test('catalogue displays loading, error with retry, and empty results', async ({ page }) => {
  await session(page)
  let requests = 0
  await page.route('**/api/materiels?*', async route => {
    requests += 1
    await new Promise(resolve => setTimeout(resolve, 150))
    return requests <= 2 ? reply(route, { message_error: 'Catalogue indisponible.' }, 500) : reply(route, list([]))
  })
  await page.goto('/materiels')
  await expect(page.getByRole('status')).toContainText('Chargement')
  await expect(page.getByRole('alert')).toContainText('Catalogue indisponible.')
  await page.getByRole('button', { name: 'Réessayer', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Aucun matériel trouvé' })).toBeVisible()
})

test('client and manager cannot open store creation; client cannot edit equipment', async ({ page }) => {
  await session(page, 'UTILISATEUR')
  await page.goto('/magasins/nouveau')
  await expect(page).toHaveURL('/forbidden')
  await page.goto(`/materiels/${equipmentId}/modifier`)
  await expect(page).toHaveURL('/forbidden')
  await page.route('**/api/profile/infos', route => reply(route, { user: { prenom: 'Sara', role: 'GESTIONNAIRE', _id: 'manager', magasinId: storeId } }))
  await page.goto('/magasins/nouveau')
  await expect(page).toHaveURL('/forbidden')
})

test('manager creates equipment only in the stores supplied by its scoped API', async ({ page }) => {
  await session(page, 'GESTIONNAIRE')
  let body
  await page.route('**/api/materiels', route => {
    body = route.request().postDataJSON()
    return reply(route, { data: { ...body, _id: equipmentId } }, 201)
  })
  await page.goto('/materiels/nouveau')
  await page.getByLabel('Nom du matériel').fill('Perceuse')
  await page.getByLabel('Référence', { exact: true }).fill('PER-001')
  await page.getByLabel('Catégorie', { exact: true }).fill('Perçage')
  await page.getByLabel('Description', { exact: true }).fill('Perceuse professionnelle.')
  await expect(page.locator('#magasinId option')).toHaveCount(2)
  await page.getByLabel('Magasin', { exact: true }).selectOption(storeId)
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page).toHaveURL(`/materiels/${equipmentId}`)
  await expect(page.getByRole('status')).toContainText('Le matériel a été ajouté.')
  expect(body.magasinId).toBe(storeId)
  expect(body.actif).toBe(true)
})

test('active booking prevents deactivation and the form displays the conflict', async ({ page }) => {
  await session(page, 'GESTIONNAIRE')
  let body
  await page.route(`**/api/materiels/${equipmentId}`, route => {
    if (route.request().method() !== 'PATCH') return reply(route, { data: equipment })
    body = route.request().postDataJSON()
    return reply(route, { message_error: 'Des reservations actives existent pour ce materiel.' }, 409)
  })
  await page.goto(`/materiels/${equipmentId}/modifier`)
  await page.getByLabel('Matériel actif', { exact: true }).uncheck()
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByRole('alert')).toContainText('Des reservations actives existent')
  await expect(page.getByLabel('Matériel actif', { exact: true })).not.toBeChecked()
  expect(body.magasinId).toBeUndefined()
})

test('a client checks date availability and stale result is cleared when dates change', async ({ page }, testInfo) => {
  await session(page, 'UTILISATEUR')
  await page.route(`**/api/materiels/${equipmentId}/disponibilite?*`, route => {
    const params = new URL(route.request().url()).searchParams
    expect(params.get('dateDebut')).toMatch(/Z$/)
    expect(params.get('dureeHeures')).toBe('1.5')
    return reply(route, { data: { disponible: true } })
  })
  await page.goto(`/materiels/${equipmentId}`)
  await expect(page.getByRole('link', { name: 'Modifier le matériel' })).toHaveCount(0)
  await page.getByLabel('Date et heure de début', { exact: true }).fill('2035-01-15T10:00')
  await page.getByLabel('Durée en heures', { exact: true }).fill('1.5')
  await page.getByRole('button', { name: 'Vérifier la disponibilité' }).click()
  await expect(page.getByRole('status')).toContainText('Disponible pour la période demandée.')
  await page.screenshot({ path: testInfo.outputPath('equipment-detail.png'), fullPage: true })
  await page.getByLabel('Date et heure de début', { exact: true }).fill('2035-01-15T11:00')
  await expect(page.getByText('Disponible pour la période demandée.', { exact: false })).toHaveCount(0)
})

test('the client dashboard renders its recent reservations without a staff dashboard call', async ({ page }) => {
  await session(page, 'UTILISATEUR')
  let staffCalls = 0
  await page.route('**/api/dashboard', route => { staffCalls += 1; return reply(route, {}, 403) })
  await page.route('**/api/reservations?*', route => reply(route, list([{ _id: 'booking', materielId: equipment, dateDebut: '2030-01-01T10:00:00Z', statut: 'CONFIRMEE' }], 1, 5)))
  await page.goto('/client')
  await expect(page.getByRole('heading', { name: 'Mes dernières réservations' })).toBeVisible()
  await expect(page.getByRole('table')).toContainText('Perceuse')
  expect(staffCalls).toBe(0)
})
