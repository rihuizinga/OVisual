import type { Page } from 'playwright/test';
import { antwoord, bijTrein, expect, openReis, OPNAME, pakTelefoon, test } from './spelen';

// Zonder grafische kaart is een klein beeld veel sneller; wat we meten verandert er niet door.
test.use({ viewport: { width: 320, height: 480 } });

const RICHTINGEN = ['Vooruit', 'Draai naar links', 'Draai naar rechts', 'Achteruit'];

/** De app zet dit klaar in de ontwikkelversie. */
interface Kijkgat {
  toneel?: {
    camera: { position: { toArray: () => number[] } };
    renderer: { info: { render: { frame: number } } };
  };
}

const camera = (page: Page) => page.evaluate(() => (window as Kijkgat).toneel!.camera.position.toArray());
/** Zo vaak is het beeld getekend. */
const beelden = (page: Page) => page.evaluate(() => (window as Kijkgat).toneel?.renderer.info.render.frame ?? 0);

/** De kaart open je in de wereld; hier openen we hem meteen, zoals na herladen. Dat scheelt een wereld bouwen. */
async function openKaart(page: Page) {
  await page.evaluate(() => {
    localStorage.setItem('ovisual.open', JSON.stringify({
      versie: 2, stapel: [{ soort: 'wereld', station: { id: 'DT', naam: 'Delft' } }, { soort: 'vliegen' }], reis: [],
    }));
    sessionStorage.setItem('ovisual.verder', 'ja');
  });
  await page.reload();
}

async function openVliegen(page: Page) {
  await openKaart(page);
  await page.getByRole('button', { name: /^Eindhoven/ }).tap();
  await page.getByRole('button', { name: 'Vlieg hierheen' }).tap();
}

async function openStation(page: Page) {
  await openReis(page, 'Den Haag HS');
  await bijTrein(page, 'Bekijk in 3D');
  await page.getByRole('button', { name: 'Binnen' }).waitFor({ timeout: 30_000 });
}

test('in het station loop je met de knoppen rond, stap je in en weer uit', async ({ app }) => {
  await openStation(app);
  await app.getByRole('button', { name: 'Binnen' }).tap();
  await app.getByRole('button', { name: 'Knoppen' }).tap();
  const begin = await camera(app);
  await app.getByRole('button', { name: 'Vooruit' }).focus();
  await app.keyboard.down('Enter');
  await expect.poll(async () => {
    const nu = await camera(app);
    return Math.hypot(nu[0]! - begin[0]!, nu[2]! - begin[2]!);
  }).toBeGreaterThan(0.5);
  await app.keyboard.up('Enter');
  await app.getByRole('button', { name: 'Trein', exact: true }).tap();
  await app.getByRole('button', { name: 'Stap in' }).tap();
  await app.getByRole('button', { name: 'Stap uit' }).tap();
  await expect(app.getByRole('button', { name: 'Binnen' })).toHaveAttribute('aria-pressed', 'true');
});

test('zonder grafische mogelijkheden zegt de app dat', async ({ app }) => {
  await app.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await openVliegen(app);
  await expect(app.getByText('Je toestel kan geen 3D tonen.')).toBeVisible();
});

// Opgelost, zie storing.e2e.ts.

test('QA-03: meerijden vertrekt niet voordat de trein op je station is geweest', async ({ app }) => {
  // Zo was het op 26 december: de plek bleef vlak voor Delft hangen, met een snelheid erbij.
  await app.route('**/api/treinposities**', (route) =>
    antwoord(route, [{ ritnummer: '2134', lat: 52.00002, lng: 4.359891, snelheid: 85, bijgewerkt: OPNAME.toISOString() }]));
  await openReis(app, 'Den Haag HS');
  await bijTrein(app, 'Rijd mee');
  await app.getByText(/Volgende stop/).waitFor();
  await app.waitForTimeout(4000);
  // Je wacht nog op het perron: de vertrektijd staat er, en geen snelheid.
  await expect(app.getByText(/Om \d\d:\d\d uit Delft/)).toBeVisible({ timeout: 1000 });
  await expect(app.getByText('km/u')).toHaveCount(0);
});

test('QA-05: tijdens een gesprek blijven de loopknoppen vrij', async ({ app }) => {
  await app.setViewportSize({ width: 390, height: 844 });
  await openStation(app);
  await app.getByRole('button', { name: 'Binnen' }).tap();
  await app.getByRole('button', { name: 'Knoppen' }).tap();
  await app.getByRole('button', { name: 'Maak een praatje' }).tap({ timeout: 20_000 });
  await app.getByRole('button', { name: 'Waar ga je heen?' }).waitFor();
  const vrij = await app.evaluate((namen) => namen.map((naam) => {
    const knop = document.querySelector(`button[aria-label="${naam}"]`)!;
    const { x, y, width, height } = knop.getBoundingClientRect();
    return knop.contains(document.elementFromPoint(x + width / 2, y + height / 2));
  }), RICHTINGEN);
  if (process.env.E2E_FOTO) await app.screenshot({ path: process.env.E2E_FOTO });
  expect(vrij).toEqual([true, true, true, true]);
});

test('QA-06: na het wegvallen van de grafische kaart komt het beeld terug', async ({ app }) => {
  await openVliegen(app);
  await expect.poll(() => beelden(app), { timeout: 30_000 }).toBeGreaterThan(0);
  await app.waitForTimeout(2000);
  const beeld = app.locator('canvas');
  const voor = (await beeld.screenshot()).length;
  await app.evaluate(async () => {
    const verlies = document.querySelector('canvas')!.getContext('webgl2')!.getExtension('WEBGL_lose_context')!;
    verlies.loseContext();
    await new Promise((klaar) => setTimeout(klaar, 500));
    verlies.restoreContext();
  });
  // Niets aanraken: het beeld moet er vanzelf weer staan. Een leeg vlak is als plaatje veel kleiner.
  await expect.poll(async () => (await beeld.screenshot()).length, { timeout: 15_000 }).toBeGreaterThan(voor * 0.7);
  if (process.env.E2E_FOTO) await app.screenshot({ path: `${process.env.E2E_FOTO}.png` });
});

/** Waar je staat in de wereld, en op wat voor vloer. */
const plek = (page: Page) => page.evaluate(() => {
  const { wereld } = window as {
    wereld?: { speler?: { stand: () => { x: number; z: number } }; navigatie: { vloerBij: (stand: object) => { id: string } | null } };
  };
  const stand = wereld?.speler?.stand();
  return stand ? { x: stand.x, z: stand.z, vloer: wereld!.navigatie.vloerBij(stand)?.id ?? null } : null;
});

/** Zo snel als een mens: binnen een halve tel op dezelfde plek telt voor de app als dubbeltik. */
async function beginHier(page: Page) {
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Begin hier' }).tap();
}

/** Eerst het laadscherm, dan daal je uit de lucht. Pas als je staat, kun je ergens heen lopen. */
async function geland(page: Page) {
  await expect(page.getByText('Op weg naar')).toBeVisible();
  await page.getByRole('button', { name: 'Loop naar' }).waitFor({ timeout: 120_000 });
  // De knop is er al even voordat het dalen begint; wacht daarom tot er echt een vloer onder je voeten is.
  await expect.poll(async () => (await plek(page))?.vloer, { timeout: 60_000 }).toBeTruthy();
}

test('kies een plek op de kaart: je begint daar, en via de speld kies je een andere', async ({ app }) => {
  // Twee keer een wereld opbouwen en landen duurt zonder grafische kaart lang.
  test.setTimeout(280_000);
  await openKaart(app);
  await app.getByRole('searchbox').fill('markt');
  await app.getByRole('list', { name: 'Gevonden plekken' }).getByRole('button', { name: /^Markt/ }).first().tap();
  await beginHier(app);
  await geland(app);
  const markt = (await plek(app))!;
  expect(Math.hypot(markt.x, markt.z)).toBeGreaterThan(300);

  await app.getByRole('button', { name: 'Loop naar' }).tap();
  await app.evaluate(() => void delete (window as { wereld?: unknown }).wereld);
  await app.getByRole('button', { name: 'Kies een plek op de kaart' }).tap();
  await app.getByRole('button', { name: /^Station Delft/ }).tap();
  await beginHier(app);
  await geland(app);
  const station = (await plek(app))!;
  expect(Math.hypot(station.x, station.z)).toBeLessThan(150);

  // De vorige wereld is weg, en je telefoon heb je nog.
  await pakTelefoon(app);
  await expect(app.getByRole('button', { name: 'Zoek reis' })).toBeVisible();
});
