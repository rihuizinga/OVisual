import { antwoord, expect, lees, openReis, OPNAME, test, zijwaarts, zoekReis } from './spelen';

test('van zoeken naar advies naar je reis', async ({ app }) => {
  await zoekReis(app);
  await expect(app.getByText('Deze reis vervalt')).toHaveCount(1);
  await app.getByRole('button').filter({ hasText: /reistijd/ }).nth(1).tap();
  await expect(app.getByText('Je trein gaat over 1 min')).toBeVisible();
  await expect(app.getByText('Vertrek van spoor 1')).toBeVisible();
});

test('een leeg formulier en twee keer dezelfde halte geven uitleg', async ({ app }) => {
  await app.getByRole('button', { name: 'Zoek reis' }).tap();
  await expect(app.getByText('Vul in waar je vertrekt.')).toBeVisible();
  await zoekReis(app, 'Delft');
  await expect(app.getByText('Kies een andere halte dan je vertrekpunt.')).toBeVisible();
});

test('de terugknop van de telefoon gaat steeds één scherm terug', async ({ app }) => {
  await openReis(app);
  await app.getByRole('button', { name: 'Trein en perron' }).first().tap();
  await expect(app.getByRole('button', { name: 'Rijtuig 1' })).toBeVisible();
  await app.goBack();
  await expect(app.getByText('Vertrek van spoor 1')).toBeVisible();
  await app.goBack();
  await expect(app.getByText('Deze reis vervalt')).toBeVisible();
  await app.goBack();
  await expect(app.getByRole('button', { name: 'Zoek reis' })).toBeVisible();
});

test('dubbel tikken opent een reis maar één keer', async ({ app }) => {
  await zoekReis(app);
  await app.getByRole('button').filter({ hasText: /reistijd/ }).nth(1).dblclick();
  await expect(app.getByText('Vertrek van spoor 1')).toBeVisible();
  await app.goBack();
  await expect(app.getByText('Deze reis vervalt')).toBeVisible();
});

test('na herladen begin je opnieuw en staat je reis bij de laatste reizen', async ({ app }) => {
  await openReis(app);
  await app.reload();
  await expect(app.getByRole('button', { name: /Utrecht Centraal.*vanaf Delft/s })).toBeVisible();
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
  await app.getByRole('button', { name: 'Trein en perron' }).first().tap();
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
    expect(await zijwaarts(app)).toBeLessThanOrEqual(0);
    await zoekReis(app);
    await app.getByText('Deze reis vervalt').waitFor();
    expect(await zijwaarts(app)).toBeLessThanOrEqual(0);
    await app.getByRole('button').filter({ hasText: /reistijd/ }).nth(1).tap();
    await app.getByText('Vertrek van spoor 1').waitFor();
    expect(await zijwaarts(app)).toBeLessThanOrEqual(0);
  });
}
