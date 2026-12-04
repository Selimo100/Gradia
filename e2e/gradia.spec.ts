import { expect, test, type Page } from '@playwright/test'

const password = 'Eine sichere Testphrase 19'

async function navigate(page: Page, name: string) {
  const navigation = page.getByRole('navigation', { name: 'Hauptnavigation' })
  const menu = page.getByRole('button', { name: 'Menü öffnen' })
  if (await menu.isVisible() && await menu.getAttribute('aria-expanded') === 'false') await menu.click()
  await navigation.getByRole('link', { name, exact: true }).click()
}

test('persists a Swiss-German academic workflow and isolates accounts', async ({ page, browser }) => {
  const email = 'person-' + crypto.randomUUID() + '@example.test'
  await page.goto('/noten')
  await expect(page.getByRole('heading', { name: 'Willkommen zurück' })).toBeVisible()
  await page.getByRole('link', { name: 'Registrieren' }).click()
  await page.getByLabel('Vorname').fill('Nina')
  await page.getByLabel('Nachname').fill('Muster')
  await page.getByLabel('E-Mail-Adresse').fill(email)
  await page.getByLabel('Passwort', { exact: true }).fill(password)
  await page.getByLabel('Passwort bestätigen').fill(password)
  await page.getByRole('button', { name: 'Konto erstellen', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Persönliche Angaben' })).toBeVisible()
  await page.getByLabel('Lehrberuf').fill('Informatikerin EFZ')
  await page.getByRole('button', { name: 'Weiter' }).click()
  await expect(page.getByRole('heading', { name: 'Ausbildung' })).toBeVisible()
  await page.reload()
  const year = Number(new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', year: 'numeric' }).format(new Date()))
  await page.getByLabel('Startjahr').fill(String(year - 1))
  await page.getByLabel('Ich besuche die Berufsmaturität (BM)').check()
  await page.getByRole('button', { name: 'Weiter' }).click()
  await expect(page.getByRole('heading', { name: 'Semester', exact: true })).toBeVisible()
  await expect(page.getByText('8. Semester', { exact: true })).toBeVisible()
  await expect(page.getByText('01.08.' + (year - 1) + ' – 14.02.' + year)).toBeVisible()
  await page.getByRole('button', { name: 'Weiter' }).click()
  await expect(page.getByRole('heading', { name: 'Erste Fächer' })).toBeVisible()

  async function subject(name: string, bm: boolean) {
    await page.getByRole('button', { name: 'Fach erstellen' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Fachname').fill(name)
    if (bm) await dialog.getByLabel('BM-relevant').check()
    await dialog.getByRole('button', { name: 'Speichern' }).click()
    await expect(dialog).toBeHidden()
  }
  await subject('Mathematik', true)
  await subject('Informatik', false)
  await page.getByRole('button', { name: 'Weiter' }).click()
  await page.getByRole('button', { name: 'Zur Übersicht' }).click()
  await expect(page.getByRole('heading', { name: 'Hallo, Nina!' })).toBeVisible()
  await expect(page.getByText('Noch keine Entwicklung verfügbar')).toBeVisible()
  const semester = page.getByRole('combobox', { name: 'Ausgewähltes Semester' })
  const selected = await semester.inputValue()

  async function assessment(title: string, name: string, own: string, classAverage: string, weight: string, verifyError = false) {
    await page.getByRole('button', { name: 'Note hinzufügen', exact: true }).first().click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('combobox', { name: 'Fach', exact: true }).selectOption({ label: name })
    await dialog.getByLabel('Prüfungstitel').fill(title)
    if (verifyError) {
      await dialog.getByLabel('Eigene Note').fill('6,25')
      await dialog.getByRole('button', { name: 'Speichern' }).click()
      await expect(dialog.getByText('Gib eine Note von 1 bis 6 ein.')).toBeVisible()
    }
    await dialog.getByLabel('Eigene Note').fill(own)
    await dialog.getByLabel('Klassenschnitt').fill(classAverage)
    await dialog.getByLabel('Gewichtung').fill(weight)
    await dialog.getByRole('button', { name: 'Speichern' }).click()
    await expect(dialog).toBeHidden()
  }
  await assessment('Algebra', 'Mathematik', '5,00', '4.5', '1', true)
  await assessment('Geometrie', 'Mathematik', '4,5', '', '0,5')
  await assessment('Funktionen', 'Mathematik', '5.5', '5', '2')
  await assessment('Softwareprojekt', 'Informatik', '4.75', '4', '1')

  function metric(label: string) { return page.locator('.kpi').filter({ has: page.getByText(label, { exact: true }) }).locator('strong') }
  await expect(metric('BM-Schnitt')).toHaveText('5.21')
  await expect(metric('Gesamtschnitt')).toHaveText('4.98')
  await expect(metric('Klassenschnitt BM')).toHaveText('4.83')
  await expect(metric('Klassenschnitt Gesamt')).toHaveText('4.42')
  await page.getByRole('button', { name: 'Gleiche Prüfungen' }).click()
  await expect(page.getByText('3 von 4 Prüfungen mit Klassenschnitt · 3 mit beiden Werten')).toBeVisible()

  await navigate(page, 'Meine Noten')
  await page.getByRole('button', { name: 'Funktionen bearbeiten' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Eigene Note').fill('6,0')
  await dialog.getByRole('button', { name: 'Speichern' }).click()
  await expect(dialog).toBeHidden()
  await page.getByRole('textbox', { name: 'Suchen' }).fill('Algebra')
  await expect(page.getByRole('button', { name: 'Funktionen bearbeiten' })).toHaveCount(0)
  await navigate(page, 'Übersicht')
  await navigate(page, 'Meine Noten')
  await expect(page.getByRole('textbox', { name: 'Suchen' })).toHaveValue('Algebra')
  await navigate(page, 'Übersicht')
  await expect(metric('BM-Schnitt')).toHaveText('5.50')
  await expect(metric('Gesamtschnitt')).toHaveText('5.13')
  const otherSemester = await semester.locator('option').evaluateAll((options, selectedId) =>
    options.map(option => (option as HTMLOptionElement).value).find(id => id !== selectedId), selected)
  await semester.selectOption(otherSemester!)
  await expect(metric('Gesamtschnitt')).toHaveText('—')
  await page.reload()
  await expect(semester).toHaveValue(otherSemester!)
  await semester.selectOption(selected)
  await expect(metric('Gesamtschnitt')).toHaveText('5.13')

  await navigate(page, 'Notenrechner')
  await page.getByRole('combobox', { name: 'Fach', exact: true }).selectOption({ label: 'Mathematik' })
  await page.getByRole('button', { name: 'Benötigten Schnitt berechnen' }).click()
  await expect(page.getByText('Benötigter Schnitt')).toBeVisible()
  await page.getByLabel('Hypothetische Note 1', { exact: true }).fill('6')
  await page.getByRole('button', { name: 'Auswirkung berechnen' }).click()
  await expect(page.getByText('5.50 → 5.61', { exact: true })).toHaveCount(2)

  const api = page.context().request
  const original = await (await api.get('/api/v1/academic')).json()
  const assessmentId = original.assessments[0].id
  const other = await browser.newContext({ baseURL: 'http://localhost:5173' })
  try {
    expect((await other.request.post('/api/v1/auth/register', {
      headers: { 'X-Gradia-Request': '1' },
      data: { firstName: 'Leo', lastName: 'Muster', email: 'other-' + crypto.randomUUID() + '@example.test', password, confirmation: password },
    })).status()).toBe(201)
    expect((await (await other.request.get('/api/v1/academic')).json()).assessments).toEqual([])
    expect((await other.request.delete('/api/v1/assessments/' + assessmentId, { headers: { 'X-Gradia-Request': '1' } })).status()).toBe(404)
    expect((await other.request.delete('/api/v1/users/me', { headers: { 'X-Gradia-Request': '1' }, data: { password } })).status()).toBe(204)
  } finally { await other.close() }

  const exportResult = await api.get('/api/v1/export/grades.csv')
  expect(await exportResult.text()).toContain('Algebra')
  await navigate(page, 'Einstellungen')
  await page.getByRole('combobox', { name: 'Farbschema', exact: true }).selectOption('DARK')
  await page.locator('section').filter({ has: page.getByRole('heading', { name: 'Darstellung und Vorgaben' }) }).getByRole('button', { name: 'Speichern' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  expect((await api.delete('/api/v1/users/me', { headers: { 'X-Gradia-Request': '1' }, data: { password } })).status()).toBe(204)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Willkommen zurück' })).toBeVisible()
})
