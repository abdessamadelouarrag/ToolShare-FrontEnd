import { test, expect } from '@playwright/test'

const makeUser = (role = 'ADMIN') => ({ _id: '507f1f77bcf86cd799439011', nom: 'Amrani', prenom: 'Sara', email: 'sara@example.com', role })
const reply = (route, json, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(json) })

async function mockApi(page, { user, installed = true } = {}) {
  await page.route('**/api/dashboard', route => reply(route, { data: { magasins: 0, materiels: 0, empruntsEnCours: 0, retoursEnRetard: 0, utilisateurs: 1, reservations: { CONFIRMEE: 0, EN_COURS: 0, TERMINEE: 0, ANNULEE: 0 } } }))
  await page.route('**/api/reservations?*', route => reply(route, { data: [], pagination: { page: 1, limit: 5, total: 0, totalPages: 0 } }))
  await page.route('**/api/installation/status', route => reply(route, { installe: installed }))
  if (user) {
    await page.addInitScript(() => sessionStorage.setItem('toolshare.token', 'existing-token'))
    await page.route('**/api/profile/infos', route => reply(route, { user }))
  }
}

async function fillAccount(page) {
  await page.getByLabel('Prénom', { exact: true }).fill('Nadia')
  await page.getByLabel('Nom', { exact: true }).fill('Idrissi')
  await page.getByLabel('Adresse e-mail').fill('Nadia@example.com')
  await page.getByLabel('Mot de passe', { exact: true }).fill('Password-123')
  await page.getByLabel('Confirmer le mot de passe', { exact: true }).fill('Password-123')
}

test('login is readable on mobile and the password can be shown', async ({ page }, testInfo) => {
  await mockApi(page)
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/login')
  await expect(page.getByRole('heading', { name: 'Connexion', exact: true })).toBeVisible()
  await expect(page.getByText('Contactez le responsable de votre magasin.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Configurer ToolShare' })).toHaveCount(0)
  const password = page.getByLabel('Mot de passe', { exact: true })
  await password.fill('test-password')
  await page.getByRole('button', { name: 'Afficher mot de passe' }).click()
  await expect(password).toHaveAttribute('type', 'text')
  await page.getByRole('button', { name: 'Masquer mot de passe' }).click()
  await expect(password).toHaveAttribute('type', 'password')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.screenshot({ path: testInfo.outputPath('login-mobile.png'), fullPage: true })
})

for (const [role, destination] of [['ADMIN', '/admin'], ['GESTIONNAIRE', '/manager'], ['UTILISATEUR', '/client']]) {
  test(`login redirects ${role} to its space`, async ({ page }) => {
    await mockApi(page)
    await page.route('**/api/auth/login', async route => {
      expect(route.request().postDataJSON()).toEqual({ email: 'sara@example.com', motDePasse: 'Password-123' })
      await new Promise(resolve => setTimeout(resolve, 250))
      return reply(route, { token: 'new-token', user: makeUser(role) })
    })
    await page.goto('/login')
    await page.getByLabel('Adresse e-mail').fill('SARA@example.com')
    await page.getByLabel('Mot de passe', { exact: true }).fill('Password-123')
    await page.getByRole('button', { name: 'Se connecter', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Connexion en cours…' })).toBeDisabled()
    await expect(page).toHaveURL(destination)
    await expect(page.getByRole('heading', { name: 'Bonjour Sara.' })).toBeVisible()
    expect(await page.evaluate(() => sessionStorage.getItem('toolshare.token'))).toBe('new-token')
  })
}

test('incorrect credentials display the server message and keep the form usable', async ({ page }) => {
  await mockApi(page)
  await page.route('**/api/auth/login', route => reply(route, { message_error: 'Email ou mot de passe incorrect !' }, 401))
  await page.goto('/login')
  await page.getByLabel('Adresse e-mail').fill('wrong@example.com')
  await page.getByLabel('Mot de passe', { exact: true }).fill('wrong-password')
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText('Email ou mot de passe incorrect !')
  await expect(page.getByRole('button', { name: 'Se connecter', exact: true })).toBeEnabled()
  expect(await page.evaluate(() => sessionStorage.getItem('toolshare.token'))).toBeNull()
})

test('protected registration returns the guest to the form after staff login', async ({ page }) => {
  await mockApi(page)
  await page.route('**/api/auth/login', route => reply(route, { token: 'staff-token', user: makeUser() }))
  await page.goto('/register')
  await expect(page).toHaveURL('/login')
  await page.getByLabel('Adresse e-mail').fill('sara@example.com')
  await page.getByLabel('Mot de passe', { exact: true }).fill('Password-123')
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click()
  await expect(page).toHaveURL('/register')
})

test('client cannot open registration or the admin space', async ({ page }) => {
  await mockApi(page, { user: makeUser('UTILISATEUR') })
  await page.goto('/register')
  await expect(page).toHaveURL('/forbidden')
  await expect(page.getByRole('heading', { name: 'Accès refusé' })).toBeVisible()
  await page.goto('/admin')
  await expect(page).toHaveURL('/forbidden')
})

test('expired persisted session is removed and asks for login', async ({ page }) => {
  await mockApi(page, { user: makeUser() })
  await page.route('**/api/profile/infos', route => reply(route, { message_error: 'Token expire' }, 401))
  await page.goto('/register')
  await expect(page).toHaveURL('/login')
  await expect(page.getByRole('status')).toContainText('Votre session a expiré')
  expect(await page.evaluate(() => sessionStorage.getItem('toolshare.token'))).toBeNull()
})

test('manager creates a client and stays signed in', async ({ page }) => {
  await mockApi(page, { user: makeUser('GESTIONNAIRE') })
  let body
  await page.route('**/api/auth/register', route => {
    expect(route.request().headers().authorization).toBe('Bearer existing-token')
    body = route.request().postDataJSON()
    return reply(route, { user: { ...body, _id: 'new-user' } }, 201)
  })
  await page.goto('/register')
  await fillAccount(page)
  await expect(page.getByLabel('Type de compte')).toHaveCount(0)
  await page.getByRole('button', { name: 'Créer le compte', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Le compte de Nadia Idrissi (nadia@example.com) a été créé.')
  expect(body).toEqual({ nom: 'Idrissi', prenom: 'Nadia', email: 'nadia@example.com', motDePasse: 'Password-123', role: 'UTILISATEUR' })
  await expect(page.getByLabel('Mot de passe', { exact: true })).toHaveValue('')
  expect(await page.evaluate(() => sessionStorage.getItem('toolshare.token'))).toBe('existing-token')
})

test('admin chooses an active store when creating a manager', async ({ page }, testInfo) => {
  await mockApi(page, { user: makeUser() })
  await page.route('**/api/magasins?*', route => reply(route, {
    data: [{ _id: 'active-store', nom: 'Magasin central', site: 'Safi', actif: true }, { _id: 'inactive-store', nom: 'Ferme', site: 'Casa', actif: false }],
    pagination: { totalPages: 1 },
  }))
  let body
  await page.route('**/api/auth/register', route => {
    body = route.request().postDataJSON()
    return reply(route, { user: body }, 201)
  })
  await page.goto('/register')
  await fillAccount(page)
  await page.getByLabel('Type de compte').selectOption('GESTIONNAIRE')
  await expect(page.getByLabel('Magasin')).toBeEnabled()
  await expect(page.locator('#magasinId option')).toHaveCount(2)
  await page.getByLabel('Magasin').selectOption('active-store')
  await page.screenshot({ path: testInfo.outputPath('register-desktop.png'), fullPage: true })
  await page.getByRole('button', { name: 'Créer le compte', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('a été créé.')
  expect(body.role).toBe('GESTIONNAIRE')
  expect(body.magasinId).toBe('active-store')
})

test('password mismatch is explained before any registration request', async ({ page }) => {
  await mockApi(page, { user: makeUser() })
  let calls = 0
  await page.route('**/api/auth/register', route => { calls += 1; return reply(route, {}, 201) })
  await page.goto('/register')
  await fillAccount(page)
  await page.getByLabel('Confirmer le mot de passe', { exact: true }).fill('Different-123')
  await page.getByRole('button', { name: 'Créer le compte', exact: true }).click()
  await expect(page.getByText('Les mots de passe ne correspondent pas.')).toBeVisible()
  await expect(page.getByLabel('Confirmer le mot de passe', { exact: true })).toBeFocused()
  expect(calls).toBe(0)
})

test('duplicate email preserves inputs and displays the API conflict', async ({ page }) => {
  await mockApi(page, { user: makeUser() })
  await page.route('**/api/auth/register', route => reply(route, { message_error: 'Email deja utilise !' }, 409))
  await page.goto('/register')
  await fillAccount(page)
  await page.getByRole('button', { name: 'Créer le compte', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText('Email deja utilise !')
  await expect(page.getByLabel('Adresse e-mail')).toHaveValue('Nadia@example.com')
  await expect(page.getByRole('button', { name: 'Créer le compte', exact: true })).toBeEnabled()
})

test('first use creates the admin through installation, without public registration', async ({ page }) => {
  await mockApi(page, { installed: false })
  let body
  await page.route('**/api/installation', route => {
    body = route.request().postDataJSON()
    return reply(route, { installe: true }, 201)
  })
  await page.goto('/login')
  await page.getByRole('link', { name: 'Configurer ToolShare' }).click()
  await fillAccount(page)
  await page.getByRole('button', { name: 'Créer le compte administrateur' }).click()
  await expect(page).toHaveURL('/login')
  await expect(page.getByRole('status')).toContainText('Votre compte administrateur est créé.')
  expect(body.role).toBeUndefined()
  expect(body.confirmation).toBeUndefined()
})

test('setup is closed once ToolShare has been initialized', async ({ page }) => {
  await mockApi(page)
  await page.goto('/setup')
  await expect(page).toHaveURL('/login')
  await expect(page.getByRole('status')).toContainText('ToolShare est déjà configuré.')
})

test('logout revokes the session through the API and clears the browser token', async ({ page }) => {
  await mockApi(page, { user: makeUser() })
  await page.route('**/api/auth/logout', route => reply(route, { message: 'Deconnexion reussie.' }))
  await page.goto('/admin')
  await page.getByRole('button', { name: 'Se déconnecter' }).click()
  await expect(page).toHaveURL('/login')
  expect(await page.evaluate(() => sessionStorage.getItem('toolshare.token'))).toBeNull()
})
