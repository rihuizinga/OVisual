import * as THREE from 'three';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Plattegrond, Voorziening } from '@/services/ov/types';
import { maakNavigatie } from '../../navigatie';
import type { maakMaterialen } from '../../spoor/materialen';
import { ligtIn } from '../../spoor/wereld';
import type { Navigatie, Stand } from '../../wereld/typen';
import { bouwWinkel } from '../../winkel/bouwWinkel';
import { plaatsWinkel } from '../../winkel/plaatsWinkel';
import { bouwStationswereld } from '../bouwStationswereld';
import kaart from '../delft/testkaart.json';
import type { Stationswereld, Stationswinkel } from '../typen';

const altijd = [1, 2, 3, 4, 5, 6, 7].map((dag) => ({ dag, van: '06:00', tot: '22:00', volgendeDag: false }));
const NAMEN = ['AH to go', 'Kiosk', 'Starbucks', 'Smullers', 'The Döner Company'];
const voorzieningen: Voorziening[] = NAMEN.map((naam) => ({
  id: naam, naam, soort: 'eten', plek: null, omschrijving: '', kleur: null, uren: altijd,
}));
const spoorstof = new Proxy({}, { get: () => new THREE.MeshStandardMaterial() }) as ReturnType<typeof maakMaterialen>;
/** Een stift die alles goedvindt en niets tekent: winkels tekenen hun etiketten zelf. */
const nepstift: object = new Proxy(() => nepstift, {
  get: (_, naam) => (naam === Symbol.toPrimitive ? () => 10 : nepstift),
  set: () => true,
});

const bouwStation = (eigenInrichting?: () => boolean) =>
  bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { spoorstof, voorzieningen, ...(eigenInrichting && { eigenInrichting }) })!;
/** Ook een zaak zonder werkende winkel moet een gewone winkel kunnen worden. */
function zetNeer({ id, naam, soort, pand }: Stationswinkel) {
  const { plek, ...maat } = pand;
  return plaatsWinkel(bouwWinkel({ ...maat, soort: soort ?? 'winkel', naam, toeval: () => 0.5, tasruimte: () => 10 }), plek, id);
}

let leeg: Stationswereld;
let zaken: { winkel: Stationswinkel; binnen: ReturnType<typeof zetNeer> }[];
let navigatie: Navigatie;

beforeAll(() => {
  vi.useFakeTimers({ now: new Date('2026-12-28T11:00:00Z') });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(nepstift as never);
  leeg = bouwStation(() => true);
  zaken = leeg.winkels.map((winkel) => ({ winkel, binnen: zetNeer(winkel) }));
  navigatie = maakNavigatie({
    vloeren: [...leeg.vloeren, ...zaken.flatMap(({ binnen }) => binnen.vloeren)],
    hindernissen: [...leeg.hindernissen, ...zaken.flatMap(({ binnen }) => binnen.hindernissen)],
  });
}, 60_000);
afterAll(() => {
  for (const { binnen } of zaken) binnen.opruimen();
  leeg.opruimen();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('elk pand krijgt een plek, een maat en een winkel die erin past', () => {
  expect(zaken).toHaveLength(NAMEN.length);
  for (const { winkel, binnen } of zaken) {
    const { plek, breed, diep, hoog } = winkel.pand;
    expect(binnen.indeling, winkel.naam).toMatchObject({ breed, diep, hoog });
    const [sin, cos] = [Math.sin(plek.hoek), Math.cos(plek.hoek)];
    // Niets staat buiten de wanden: opzij en naar achteren gemeten vanaf het midden van de voorkant.
    for (const [x, z] of binnen.hindernissen.flatMap(({ vlak }) => vlak)) {
      const [dx, dz] = [x - plek.x, z - plek.z];
      expect(Math.abs(dx * cos + dz * sin), winkel.naam).toBeLessThanOrEqual(breed / 2 + 0.04);
      expect(dx * sin - dz * cos, winkel.naam).toBeLessThanOrEqual(diep + 0.01);
    }
  }
});

test('van de straat loop je bij elke winkel naar het schap en naar de kassa', () => {
  const ingang = leeg.plekken.find(({ soort }) => soort === 'ingang')!;
  for (const { winkel, binnen } of zaken) {
    const { kassa } = binnen.plekken;
    const doelen: Stand[] = [...kassa, ...binnen.ruimte.vakken.map(({ sta }) => sta)];
    expect(doelen.length, winkel.naam).toBeGreaterThan(0);
    const voordeur = leeg.plekken.find(({ id }) => id === winkel.id)!;
    expect(navigatie.route(ingang, voordeur), winkel.naam).not.toBeNull();
    // Elke staplek één keer: vakken boven elkaar delen er een.
    const uniek = [...new Map(doelen.map((doel) => [`${doel.x.toFixed(1)} ${doel.z.toFixed(1)}`, doel])).values()];
    const mis = uniek.filter((doel) => !navigatie.route(voordeur, doel));
    expect(mis.length, `${winkel.naam}: ${mis.length} van ${uniek.length} niet te bereiken`).toBe(0);
  }
}, 60_000);

test('een leeg pand heeft geen vloer; zonder de keuze richten we het zelf in', () => {
  const vol = bouwStation();
  for (const { id, pand } of leeg.winkels) {
    const midden: [number, number] = [pand.plek.x + Math.sin(pand.plek.hoek), pand.plek.z - Math.cos(pand.plek.hoek)];
    const erop = ({ vloeren }: Stationswereld) =>
      vloeren
        .filter(({ vlak, gaten }) => ligtIn(midden, vlak) && !gaten?.some((gat) => ligtIn(midden, gat)))
        .filter(({ hoogte }) => Math.abs(hoogte(...midden) - pand.plek.y) < 1);
    expect(erop(leeg), id).toEqual([]);
    expect(erop(vol).map((vloer) => vloer.id), id).toEqual([id]);
  }
  vol.opruimen();
});

test('van alle zaken met een grill krijgt alleen The Döner Company een eigen binnenkant', () => {
  expect(leeg.winkels.find(({ naam }) => naam === 'The Döner Company')?.soort).toBe('grill');
  const [bron] = voorzieningen;
  const anders = bouwStationswereld(kaart as unknown as Plattegrond, 'DT', {
    spoorstof, eigenInrichting: () => true, voorzieningen: [{ ...bron!, id: 'x', naam: 'Döner en burgers' }],
  })!;
  expect(anders.winkels.map(({ naam, soort }) => [naam, soort])).toEqual([['Döner en burgers', null]]);
  anders.opruimen();
});
