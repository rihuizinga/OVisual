import { expect, test } from 'vitest';
import { maakNavigatie } from '../../navigatie';
import type { Punt } from '../../spoor/spoorpad';
import { STIL } from '../../wereld/bediening';
import { maakSpeler } from '../../wereld/speler';
import type { Plaats, Stand, Vloer } from '../../wereld/typen';
import { DEUREN, HALF } from '../model/maten';
import { STOELEN } from '../model/stoelen';
import { naarBus, naarWereld, puntNaarWereld } from './ligging';
import { isInBus, maakBusdeel } from './loopdeel';

/** Schuin, want zo staat hij in Delft ook. */
const BUS: Stand = { x: 40, y: -0.07, z: -25, hoek: 0.9 };
const STOEP = 0.07;
const vlak = ([[-1, -4], [3, -4], [3, 14], [-1, 14]] as Punt[]).map(([x, z]): Punt => [x + HALF + 1.12, z]);
const stoep: Vloer = { id: 'stoep', soort: 'straat', hoogte: () => 0, vlak: vlak.map((punt) => puntNaarWereld(BUS, punt)) };

function opzet(open = true, kniel = 1) {
  const deel = maakBusdeel(BUS, { naam: 'bus', open: () => open, kniel: () => kniel, stoep: STOEP, bezet: new Set() });
  const navigatie = maakNavigatie({ vloeren: [stoep] });
  navigatie.voegToe(deel);
  return { navigatie, ...deel };
}
const buiten = (z: number): Plaats => naarWereld(BUS, { x: HALF + 1.2, y: STOEP, z });
const deur = (i: number) => (DEUREN[i]!.van + DEUREN[i]!.tot) / 2;

/** Loopt met de echte benen, en zegt hoe ver hij ervandaan blijft. */
function loop({ navigatie }: ReturnType<typeof opzet>, van: Plaats, naar: Plaats): number {
  const speler = maakSpeler({ ...van, hoek: 0 });
  const route = navigatie.route(van, naar);
  if (!route) return Infinity;
  speler.volg(route);
  for (let i = 0; i < 900 && speler.onderweg(); i++) {
    speler.ververs(1 / 30, STIL, 0, 5, { navigatie, liften: [], landing: () => null, zweefhoogte: 45 });
  }
  const { x, z } = speler.stand();
  return Math.hypot(x - naar.x, z - naar.z);
}

test('van de stoep door elke deur naar elke stoel, en weer terug', () => {
  const bus = opzet();
  expect(bus.zitplekken).toHaveLength(STOELEN.length);
  const mis = bus.zitplekken.flatMap(({ id, gang }) => DEUREN.flatMap((_, i) => [
    ...(loop(bus, buiten(deur(i)), gang) < 0.4 ? [] : [`heen ${id} deur ${i}`]),
    ...(loop(bus, gang, buiten(deur(i))) < 0.4 ? [] : [`terug ${id} deur ${i}`]),
  ]));
  expect(mis).toEqual([]);
});

test('met de deuren dicht kom je er niet in of uit, waar je ook duwt', () => {
  const { navigatie, zitplekken } = opzet(false, 0);
  for (let hoek = 0; hoek < 2 * Math.PI; hoek += 0.4) {
    for (const van of [zitplekken[0]!.gang, zitplekken.at(-1)!.gang, naarWereld(BUS, { x: 0.3, y: 0.33, z: deur(1) })]) {
      let plek = van;
      for (let i = 0; i < 150; i++) plek = navigatie.stap(plek, Math.sin(hoek) * 0.2, Math.cos(hoek) * 0.2);
      expect(isInBus(naarBus(BUS, plek))).toBe(true);
    }
  }
  let plek = buiten(deur(0));
  for (let i = 0; i < 40; i++) plek = navigatie.stap(plek, -Math.cos(BUS.hoek) * 0.1, -Math.sin(BUS.hoek) * 0.1);
  expect(isInBus(naarBus(BUS, plek))).toBe(false);
});

/** Alle plekken in de bus waar je kunt komen door te lopen, op een raster. */
function bereikbaar({ navigatie, zitplekken }: ReturnType<typeof opzet>): Plaats[] {
  const [open, gezien] = [[zitplekken[0]!.gang], new Map<string, Plaats>()];
  for (let plek = open.pop(); plek; plek = open.pop()) {
    const hier = naarBus(BUS, plek);
    const sleutel = `${Math.round(hier.x * 5)},${Math.round(hier.z * 5)}`;
    if (gezien.has(sleutel) || !isInBus(hier)) continue;
    gezien.set(sleutel, plek);
    for (let i = 0; i < 8; i++) open.push(navigatie.stap(plek, Math.sin((i * Math.PI) / 4) * 0.2, Math.cos((i * Math.PI) / 4) * 0.2));
  }
  return [...gezien.values()];
}

test('waar je in de bus ook komt, je kunt er altijd uit', () => {
  const bus = opzet();
  const plekken = bereikbaar(bus);
  expect(plekken.length).toBeGreaterThan(80);
  const mis = plekken.filter((plek) => loop(bus, plek, buiten(deur(1))) > 0.4).map((plek) => naarBus(BUS, plek));
  expect(mis).toEqual([]);
});

test.each([0, 1])('ligt er straat onder de bus, dan stap je nog steeds niet door de wand (kniel %s)', (kniel) => {
  const { navigatie, zitplekken } = opzet(false, kniel);
  const grond = ([[-6, -6], [6, -6], [6, 18], [-6, 18]] as Punt[]).map((punt) => puntNaarWereld(BUS, punt));
  navigatie.voegToe({ vloeren: [{ id: 'grond', soort: 'straat', hoogte: () => 0, vlak: grond }], hindernissen: [] });
  const mis: string[] = [];
  for (let hoek = 0; hoek < 2 * Math.PI; hoek += 0.4) {
    for (const { id, gang } of zitplekken) {
      let plek = gang;
      for (let i = 0; i < 120; i++) plek = navigatie.stap(plek, Math.sin(hoek) * 0.1, Math.cos(hoek) * 0.1);
      const hier = naarBus(BUS, plek);
      if (!isInBus(hier) || hier.y < 0.2) mis.push(`${id} ${hoek.toFixed(1)}: ${JSON.stringify(hier)}`);
    }
  }
  expect(mis).toEqual([]);
});
