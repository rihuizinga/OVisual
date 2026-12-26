import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import kaart from '../omgeving/kaarten/DT.json';
import centrum from '../omgeving/centrum/DT.json';
import { ovService } from './ovService';

const UREN = [{ dag: 1, van: '06:00', tot: '20:00' }];
const KIOSK = [{ id: 'k', naam: 'Kiosk', soort: 'eten', plek: null, omschrijving: '', kleur: null, uren: UREN }];

/** De server antwoordt na zoveel milliseconden; het bestand van de website is er meteen. */
function server(naMs: number, antwoord: unknown = KIOSK) {
  vi.stubGlobal('fetch', vi.fn(async (adres: string) => {
    if (adres.includes('kaarten/DT')) return new Response(JSON.stringify(kaart));
    if (adres.includes('centrum/DT')) return new Response(JSON.stringify(centrum));
    await new Promise((klaar) => setTimeout(klaar, naMs));
    return antwoord ? new Response(JSON.stringify(antwoord)) : new Response('{}', { status: 503 });
  }));
}
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('de plattegrond en straten van Delft wachten niet op de server', async () => {
  server(60_000);
  expect((await ovService.plattegrond('DT'))!.sporen.length).toBeGreaterThan(3);
  const grond = await ovService.grond('DT');
  expect(grond.wegdelen.length).toBeGreaterThan(1000);
  expect(grond.paden!.length).toBeGreaterThan(100);
});

test('een vlotte server geeft de openingstijden, bij een trage komen alleen de zaken', async () => {
  server(200);
  const vlot = ovService.voorzieningen('DT');
  await vi.advanceTimersByTimeAsync(300);
  expect(await vlot).toEqual(KIOSK);
  server(60_000);
  const traag = ovService.voorzieningen('DT');
  await vi.advanceTimersByTimeAsync(900);
  expect((await traag).length).toBeGreaterThan(10);
});

test('van een ander station wachten we op de server', async () => {
  server(5000);
  const vraag = ovService.voorzieningen('UT');
  await vi.advanceTimersByTimeAsync(6000);
  expect(await vraag).toEqual(KIOSK);
});
