import { antwoord, bijTrein, expect, lees, openReis, OPNAME, pakTelefoon, rustig, test, zijwaarts, zoekReis } from './spelen';

test.use({ zonder3d: true });

test('van zoeken naar advies naar je reis', async ({ app }) => {
  await zoekReis(app);
  await expect(app.getByText('Deze reis vervalt')).toHaveCount(1);
  await app.getByRole('button').filter({ hasText: /reistijd/ }).filter({ hasNotText: 'vervalt' }).first().tap();
  await expect(app.getByText('Je trein gaat over 1 min')).toBeVisible();
  await expect(app.getByText('Vertrek van spoor 1')).toBeVisible();
});

test('een leeg formulier en twee keer dezelfde halte geven uitleg', async ({ app }) => {
  await pakTelefoon(app);
  await app.getByRole('button', { name: 'Zoek reis' }).tap();
  await expect(app.getByText('Vul in waar je vertrekt.')).toBeVisible();
  await zoekReis(app, 'Delft');
  await expect(app.getByText('Kies een andere halte dan je vertrekpunt.')).toBeVisible();
});

test('de terugknop van de telefoon gaat steeds één scherm terug', async ({ app }) => {
  await openReis(app);
  await bijTrein(app, 'Trein en perron');
  await expect(app.getByRole('button', { name: 'Rijtuig 1' })).toBeVisible();
  await app.goBack();
  await expect(app.getByText('Vertrek van spoor 1')).toBeVisible();
  await app.goBack();
  await expect(app.getByText('1 reis gaat niet door')).toBeVisible();
  await app.goBack();
  await expect(app.getByRole('button', { name: 'Zoek reis' })).toBeVisible();
  await app.goBack();
  await expect(app.getByRole('dialog', { name: 'Je telefoon' })).toHaveCount(0);
});

test('stop je je telefoon weg, dan staat je reis er later nog op', async ({ app }) => {
  await openReis(app);
  await app.getByRole('button', { name: 'Stop je telefoon weg' }).tap();
  await expect(app.getByRole('dialog', { name: 'Je telefoon' })).toHaveCount(0);
  await expect(app.getByRole('button', { name: 'Pak je telefoon' })).toBeFocused();
  await pakTelefoon(app);
  await expect(app.getByText('Vertrek van spoor 1')).toBeVisible();
});

test('Escape gaat één scherm terug, en stopt op het eerste scherm je telefoon weg', async ({ app }) => {
  await zoekReis(app);
  await app.getByText('1 reis gaat niet door').waitFor();
  await rustig(app);
  await app.keyboard.press('Escape');
  await expect(app.getByRole('button', { name: 'Zoek reis' })).toBeVisible();
  await rustig(app);
  await app.keyboard.press('Escape');
  await expect(app.getByRole('dialog', { name: 'Je telefoon' })).toHaveCount(0);
});

test('dubbel tikken opent een reis maar één keer', async ({ app }) => {
  await zoekReis(app);
  await app.getByRole('button').filter({ hasText: /reistijd/ }).filter({ hasNotText: 'vervalt' }).first().dblclick();
  await expect(app.getByText('Vertrek van spoor 1')).toBeVisible();
  await app.goBack();
  await expect(app.getByText('1 reis gaat niet door')).toBeVisible();
});

test('na herladen begin je in de wereld, en staat je reis nog op je telefoon', async ({ app }) => {
  await openReis(app);
  await app.reload();
  await pakTelefoon(app);
  await expect(app.getByText('Vertrek van spoor 1')).toBeVisible();
});

test('een vertraagde trein toont de nieuwe tijd', async ({ app }) => {
  const reizen = lees('reizen-utrecht') as { etappes: { vertrek: { verwacht: string } }[] }[];
  for (const reis of reizen) reis.etappes[0]!.vertrek.verwacht = new Date(OPNAME.getTime() + 9 * 60_000).toISOString();
  await app.route('**/api/reizen**', (route) => antwoord(route, reizen));
  await openReis(app);
  await expect(app.getByText('Je trein gaat over 9 min')).toBeVisible();
});

test('zonder samenstelling zegt de app dat eerlijk', async ({ app }) => {
  await app.route('**/api/trein?**', (route) => route.fulfill({ json: null }));
  await openReis(app);
  await bijTrein(app, 'Trein en perron');
  await expect(app.getByText(/niet bekend|geen gegevens|nog niet/i).first()).toBeVisible();
});

test('zonder toestemming voor je plek legt de kaart uit wat je kunt doen', async ({ app }) => {
  await openReis(app);
  await app.getByRole('button', { name: 'Plattegrond Delft' }).tap();
  await app.getByRole('button', { name: 'Mijn plek en richting' }).tap();
  await expect(app.getByText(/Geef toestemming voor je locatie/)).toBeVisible();
});

const SCHERMEN = [['klein', 320, 568], ['gedraaid', 844, 390], ['tablet', 820, 1180], ['computer', 1440, 900]] as const;

for (const [naam, width, height] of SCHERMEN) {
  test(`op een scherm dat ${naam} is valt niets buiten beeld`, async ({ app }) => {
    await app.setViewportSize({ width, height });
    await pakTelefoon(app);
    expect(await zijwaarts(app)).toBeLessThanOrEqual(0);
    await zoekReis(app);
    await app.getByText('1 reis gaat niet door').waitFor();
    expect(await zijwaarts(app)).toBeLessThanOrEqual(0);
    await app.getByRole('button').filter({ hasText: /reistijd/ }).filter({ hasNotText: 'vervalt' }).first().tap();
    await app.getByText('Vertrek van spoor 1').waitFor();
    expect(await zijwaarts(app)).toBeLessThanOrEqual(0);
  });
}
