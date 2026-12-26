import { expect, openReis, test, zoekReis } from './spelen';

test('een storing op de server is te herstellen met Opnieuw', async ({ app }) => {
  await app.route('**/api/reizen**', (route) => route.fulfill({ status: 500 }));
  await zoekReis(app);
  await expect(app.getByText('Reisadvies ophalen lukt nu niet.')).toBeVisible();
  await app.unroute('**/api/reizen**');
  await app.getByRole('button', { name: 'Opnieuw' }).tap();
  await expect(app.getByText('Deze reis vervalt')).toBeVisible();
});

test('valt het internet weg, dan blijft je reis staan met een waarschuwing', async ({ app }) => {
  await openReis(app);
  await app.route('**/api/**', (route) => route.abort());
  await app.clock.runFor(61_000);
  await expect(app.getByText('Verversen lukt nu niet. Tijden kunnen verouderd zijn.')).toBeVisible();
  await expect(app.getByRole('button', { name: 'Plattegrond Delft' })).toBeVisible();
});

// Bekende fouten: deze proeven horen nu te zakken. Is een fout opgelost, dan meldt de proef dat; haal dan `.fail` weg.

test.fail('QA-01: na terugkomst uit een ander scherm klopt het aantal minuten meteen', async ({ app }) => {
  await openReis(app, 'Den Haag HS');
  await expect(app.getByText('Je trein gaat over 18 min')).toBeVisible();
  await app.getByRole('button', { name: 'Trein en perron' }).first().tap();
  await app.getByRole('button', { name: 'Rijtuig 1' }).waitFor();
  await app.clock.runFor(10 * 60_000);
  await app.goBack();
  await expect(app.getByText('Je trein gaat over 8 min')).toBeVisible({ timeout: 3000 });
});

test.fail('QA-02: lukt een scherm niet te laden, dan ben je je reis niet kwijt', async ({ app }) => {
  await openReis(app);
  await app.route('**/assets/**', (route) => route.abort());
  await app.getByRole('button', { name: 'Volg op kaart' }).first().tap();
  await expect(app.getByRole('button', { name: /Opnieuw/ })).toBeVisible();
  await app.unroute('**/assets/**');
  await app.goBack();
  await expect(app.getByText('Vertrek van spoor 1')).toBeVisible({ timeout: 3000 });
});

test.fail('QA-04: slaapt de server, dan zie je bij het zoeken van een halte dat de app bezig is', async ({ app }) => {
  await app.route('**/api/haltes**', () => undefined);
  await app.getByRole('combobox', { name: 'Van' }).fill('Delft');
  await app.clock.runFor(5000);
  await expect(app.getByText(/zoeken|laden|moment|wakker/i).filter({ visible: true }).first()).toBeVisible({ timeout: 3000 });
});
