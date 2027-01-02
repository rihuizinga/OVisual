import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { maakToeval } from '../../fiets';
import { TRAMOVERSTEEK } from '../../navigatie';
import { STIL, type Stuur } from '../bediening';
import { doe, huurding, langs, maakDelft, SEC, zoekWeg } from './fietsproef';

beforeAll(() => void vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null));
afterAll(() => vi.restoreAllMocks());

test('je fietst nergens in het station, op een trap of op het spoor', async () => {
  const { grond, station } = await maakDelft();
  for (const plek of station.wereld.plekken) {
    const soort = station.navigatie.vloerBij(plek)?.soort;
    // De helling naar de Coenderstraat en het pad langs de gracht zijn op de kaart een fietspad.
    const verwacht = ['stalling-west', 'stalling-gracht', 'stalling-zuid'].includes(plek.id) ? 'fietspad' : 'voetgebied';
    if (soort !== 'straat') expect(grond.rijdbaar(plek)?.soort ?? 'voetgebied', plek.id).toBe(verwacht);
    if (soort === 'perron') expect(grond.rijdbaar(plek)).toBeNull();
  }
});

test('zelf rijd je over stoep en trambaan, een ander houdt zich aan de weg, en in de hal loop je', async () => {
  const { grond, station: { navigatie } } = await maakDelft();
  const gezien = { stoep: 0, tram: 0, binnen: 0 };
  for (let x = -150; x < 150; x += 1.5) for (let z = -150; z < 150; z += 1.5) {
    const plek = { x, y: 0, z };
    const [vloer, zelf] = [navigatie.vloerBij(plek), grond.rijdbaar(plek)];
    if (!vloer || !zelf) continue;
    const buiten = vloer.id.startsWith('stoep:') ? 'stoep' : vloer.id.startsWith(TRAMOVERSTEEK) ? 'tram' : null;
    const soort = vloer.soort === 'hal' ? 'binnen' : buiten;
    if (!soort) continue;
    gezien[soort]++;
    expect(zelf.soort, vloer.id).toBe(soort === 'binnen' ? 'voetgebied' : 'straat');
    expect(grond.netjes(plek)?.soort, vloer.id).toBe('voetgebied');
  }
  expect(gezien.stoep).toBeGreaterThan(500);
  expect(gezien.tram).toBeGreaterThan(5);
  expect(gezien.binnen).toBeGreaterThan(20);
});

test('kriskras door Delft blijf je op de fiets, ook over stoep en plein, en rijd je nooit van een rand', { timeout: 60_000 }, async () => {
  const delft = await maakDelft();
  const { fiets, speler, grond, station: { navigatie } } = delft;
  speler.verplaats(huurding(delft).sta!());
  doe(delft, 'incheck');
  doe(delft, 'huur');
  expect(langs(delft, zoekWeg(delft).van)).toBe(true);
  expect(fiets.rijdt()).toBe(true);
  const toeval = maakToeval(11);
  const bezocht = new Set<string>();
  let [stuur, gereden, koers]: [Stuur, number, number] = [STIL, 0, 0];
  let [gefietst, opStoep] = [0, 0];
  for (let i = 0; i < 16_000; i++) {
    // Elke twintig seconden een andere kant op, en onderweg slingeren.
    if (i % 400 === 0) koers = toeval() * 2 * Math.PI;
    const over = koers - speler.stand().hoek;
    const opzij = Math.atan2(Math.sin(over), Math.cos(over)) / 2 + (toeval() * 2 - 1) ** 3;
    if (i % 30 === 0) stuur = { opzij: Math.max(-1, Math.min(1, opzij)), vooruit: toeval() < 0.06 ? -1 : 1, rennen: toeval() < 0.3 };
    const voor = speler.stand();
    const na = fiets.ververs(SEC, stuur, 0)!;
    gereden += Math.hypot(na.x - voor.x, na.z - voor.z);
    const vloer = navigatie.vloerBij(na);
    // Nooit met je voeten over de rand van een brug of kade; in de hal en de stalling staan er muren.
    if (vloer?.soort === 'straat') {
      for (const [dx, dz] of [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]] as const) {
        // Tussen twee stukken stoep van de kaart zit soms een kiertje van een paar centimeter: dat is geen rand.
        const grondNaast = [1, 2].some((keer) => [0, 0.5].some((lager) =>
          navigatie.vloerBij({ x: na.x + dx * keer, y: na.y - lager, z: na.z + dz * keer })));
        expect(grondNaast, `rand ${na.x} ${na.z}`).toBe(true);
      }
    }
    if (na.gebaar !== 'fietsen') continue;
    gefietst++;
    if (vloer?.id.startsWith('stoep:')) opStoep++;
    // Op de drempel van een helling of deur stap je pas af als je voorwiel er ook helemaal op staat.
    const onderWielen = [-0.6, 0, 0.6].map((m) =>
      grond.rijdbaar({ x: na.x + Math.sin(na.hoek) * m, y: na.y, z: na.z - Math.cos(na.hoek) * m }));
    // Ook het fietspad langs de gracht en de helling van de stalling tellen; alleen in voetgebied hoor je af te stappen.
    expect(onderWielen.some((deel) => deel && deel.soort !== 'voetgebied'), `${vloer?.id} ${na.x} ${na.z}`).toBe(true);
    bezocht.add(`${Math.round(na.x / 20)} ${Math.round(na.z / 20)}`);
  }
  expect(gefietst).toBeGreaterThan(11_000);
  expect(opStoep).toBeGreaterThan(1000);
  expect(gereden).toBeGreaterThan(800);
  expect(bezocht.size).toBeGreaterThan(12);
});
