import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test as basis, type Page, type Route } from 'playwright/test';

/** De gegevens zijn opgenomen op 26 december 2026; de klok van de proef staat daarom op dat moment. */
export const OPNAME = new Date('2026-12-26T11:06:00Z');

export const lees = (naam: string) => JSON.parse(readFileSync(join(__dirname, 'gegevens', `${naam}.json`), 'utf8')) as unknown;

type Antwoord = (vraag: URLSearchParams) => unknown;

const ANTWOORDEN: Record<string, Antwoord> = {
  status: () => ({ status: 'ok' }),
  haltes: (vraag) => (lees('haltes') as { naam: string }[])
    .filter(({ naam }) => naam.toLowerCase().includes(vraag.get('zoek')!.toLowerCase())),
  reizen: (vraag) => lees(vraag.get('naar') === 'GV' ? 'reizen-denhaag' : 'reizen-utrecht'),
  treinstatus: () => ({ stand: 'onderweg', afstandKm: 4.3, bijgewerkt: OPNAME.toISOString() }),
  trein: () => lees('trein'),
  treinposities: () => [],
  vertrekken: () => lees('vertrekken-delft'),
  plattegrond: () => lees('plattegrond-delft'),
  ritlijn: () => lees('ritlijn-denhaag'),
  looproute: () => null,
  weer: () => lees('weer'),
};

export const antwoord = (route: Route, gegevens: unknown) => route.fulfill({ json: gegevens });

export async function vangVerkeer(page: Page) {
  await page.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
  await page.route('**/api/**', (route) => {
    const { pathname, searchParams } = new URL(route.request().url());
    // Een nagemaakt zijaanzicht: de tekeningen van NS horen niet in deze map.
    if (pathname.includes('/treinbeeld/')) return route.fulfill({ path: join(__dirname, 'gegevens/treinbeeld.png') });
    const geef = ANTWOORDEN[pathname.split('/').at(-1)!];
    return geef ? antwoord(route, geef(searchParams)) : route.fulfill({ status: 404 });
  });
}

/** Opent de app op het moment van de opname; een fout in de pagina laat elke proef zakken. */
export const test = basis.extend<{ app: Page }>({
  app: async ({ page }, gebruik) => {
    const fouten: string[] = [];
    page.on('pageerror', (fout) => fouten.push(fout.message));
    await vangVerkeer(page);
    await page.clock.install({ time: OPNAME });
    await page.goto('/');
    await gebruik(page);
    if (fouten.length > 0) throw new Error(`Fout in de pagina: ${fouten.join('; ')}`);
  },
});

export { expect } from 'playwright/test';

export async function kiesHalte(page: Page, veld: 'Van' | 'Naar', naam: string) {
  await page.getByRole('combobox', { name: veld }).fill(naam);
  await page.getByRole('option', { name: new RegExp(`^${naam}`) }).first().tap();
}

export async function zoekReis(page: Page, naar = 'Utrecht Centraal') {
  await kiesHalte(page, 'Van', 'Delft');
  await kiesHalte(page, 'Naar', naar);
  await page.getByRole('button', { name: 'Zoek reis' }).tap();
}

/** De eerste reis die niet vervalt. */
export async function openReis(page: Page, naar?: string) {
  await zoekReis(page, naar);
  await page.getByRole('button').filter({ hasText: /reistijd/ }).filter({ hasNotText: 'vervalt' }).first().tap();
  await page.getByRole('button', { name: 'Plattegrond Delft' }).waitFor();
}

/** Kiest iets bij de eerste trein van de reis; die knoppen staan achter "Bekijk je trein". */
export async function bijTrein(page: Page, knop: 'Trein en perron' | 'Bekijk in 3D' | 'Rijd mee' | 'Volg op kaart') {
  await page.getByText('Bekijk je trein').first().tap();
  await page.getByRole('button', { name: knop }).first().tap();
}

export const zijwaarts = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
