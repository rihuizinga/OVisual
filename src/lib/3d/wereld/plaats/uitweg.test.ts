import { expect, it } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import type { Terreindeel } from '../../../wegen/grond';
import { maakNavigatie, maakOverzicht } from '../../navigatie';
import { vierkant } from '../../navigatie/test/hulp';
import type { Vloer } from '../typen';
import { zoekPlekRond } from './landing';
import { zoekUitweg } from './uitweg';

/** Een los stukje stoep in het westen, en tien meter verder de stoep die wel ergens heen gaat. */
const [los, vast] = [vierkant(0, 0, 6, 6), vierkant(16, -40, 24, 40)];
const van = { x: 3, y: 0, z: 3 };
const zitVast = ([x, z]: readonly [number, number]) => x > 16 && x < 24 && Math.abs(z) < 40;

/** Net als op de kaart, maar dan meteen in meters. */
const ring = (rand: ReturnType<typeof vierkant>) => rand.map(([x, z]): [number, number] => [x, z]);
const deel = (laag: Terreindeel['laag'], functie: string | null, x1: number, z1: number, x2: number, z2: number): Terreindeel =>
  ({ laag, functie, oppervlak: null, hoogte: 0, randen: [ring(vierkant(x1, z1, x2, z2))] });
const stoepen = [los, vast].map((rand) => ({
  soort: 'voetgebied' as const, verharding: null, functie: 'voetpad', oppervlak: null, hoogte: 0, randen: [ring(rand)],
}));
const station = (sporen: unknown[] = []) => ({ sporen, perrons: [] }) as unknown as Plattegrond;
const zoek = (...terrein: Terreindeel[]) =>
  zoekUitweg({ naar: ([a, b]) => [a, b], wegdelen: stoepen, terrein, plattegrond: station() }, van, zitVast);

it('gaat recht over het gras naar de straat die wel verder gaat, en je kunt er echt lopen', () => {
  const uitweg = zoek(deel('begroeid', null, 6, -40, 16, 40))!;
  expect(uitweg.eind.x).toBeGreaterThan(16);
  expect(uitweg.eind.x).toBeLessThan(19);
  const vloer = (id: string, vlak: Vloer['vlak']): Vloer => ({ id, soort: 'straat', vlak, hoogte: () => 0 });
  const navigatie = maakNavigatie({ vloeren: [vloer('stoep:los', los), vloer('stoep:vast', vast)] });
  const doel = { x: 20, y: 0, z: 30 };
  expect(navigatie.route(van, doel)).toBeNull();
  navigatie.voegToe({ vloeren: [uitweg.vloer] });
  expect(navigatie.route(van, doel)).not.toBeNull();
});

it.each([
  ['water', deel('water', 'waterloop', 6, -40, 16, 40)],
  ['het spoor', deel('weg', 'spoorbaan', 6, -40, 16, 40)],
  ['een berm van het spoor', deel('begroeid', 'berm spoorbaan', 6, -40, 16, 40)],
  ['een gebouw', deel('pand', null, 6, -40, 16, 40)],
  ['een muur in het gras', [deel('begroeid', null, 6, -40, 16, 40), deel('muur', 'kademuur', 10, -40, 11, 40)]],
  ['grond die de kaart niet kent', []],
] as const)('gaat nooit over %s', (_, terrein) => {
  expect(zoek(...[terrein].flat())).toBeNull();
});

it('gaat om het water heen als er ernaast gras ligt', () => {
  const uitweg = zoek(deel('water', 'waterloop', 6, -40, 16, 4), deel('begroeid', null, 6, 4, 16, 40))!;
  expect(uitweg.eind.z).toBeGreaterThan(5);
});

it('landt alleen waar je ook weer weg kunt', async () => {
  const overzicht = maakOverzicht([-20, -50, 40, 50], () => [los, vast].map((rand) => ({ ringen: [rand], stoep: true })));
  expect(overzicht.zitVast([3, 3])).toBeNull();
  const klaar = overzicht.meetVast([20, 0]);
  overzicht.werk(1000);
  await klaar;
  expect([overzicht.zitVast([3, 3]), overzicht.zitVast([20, 30]), overzicht.zitVast([500, 0])]).toEqual([false, true, false]);
  const vloeren = [los, vast].map((vlak, i): Vloer => ({ id: `stoep:${i}`, soort: 'straat', vlak, hoogte: () => 0 }));
  const landing = zoekPlekRond(maakNavigatie({ vloeren }), ({ x, z }) => overzicht.zitVast([x, z]) !== false);
  expect(landing(van)!.x).toBeGreaterThan(16);
});

it('landt niet in een boom of op een bankje', () => {
  const plein: Vloer = { id: 'stoep:plein', soort: 'straat', vlak: vierkant(-20, -20, 20, 20), hoogte: () => 0 };
  const boom = { vlak: vierkant(-0.4, -0.4, 0.4, 0.4), van: 0, tot: 3 };
  const navigatie = maakNavigatie({ vloeren: [plein], hindernissen: [boom] });
  const plek = zoekPlekRond(navigatie)({ x: 0, y: 0, z: 0 })!;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const na = navigatie.stap(plek, dx * 0.5, dz * 0.5);
    expect(Math.hypot(na.x - plek.x, na.z - plek.z)).toBeGreaterThan(0.4);
  }
});

it('gaat niet over een spoor waar de kaart gewoon gras tekent', () => {
  const plattegrond = station([{ soort: 'trein', hoogte: 1, lijn: [[11, -40], [11, 40]] }]);
  const terrein = [deel('begroeid', null, 6, -40, 16, 40)];
  expect(zoekUitweg({ naar: ([a, b]) => [a, b], wegdelen: stoepen, terrein, plattegrond }, van, zitVast)).toBeNull();
});
