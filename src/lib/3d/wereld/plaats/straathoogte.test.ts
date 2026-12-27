import { expect, test } from 'vitest';
import type { Grond } from '@/lib/wegen/grond';
import { pakUit, type IngepakteGrond } from '@/lib/wegen/inpakken';
import station from '@/services/omgeving/kaarten/DT.json';
import type { Plattegrond } from '@/services/ov/types';
import { beginRoute, volgRoute } from '../../navigatie';
import { maakStraathoogte } from '../../omgeving/straat/hoogte/straathoogte';
import type { Plaats } from '../typen';
import { bouwStationsplaats } from './stationsplaats';

/** Zo diep ligt de rijbaan onder de stoep. */
const STOEPRAND_M = 0.08;
const plattegrond = station.plattegrond as unknown as Plattegrond;
/** Zoals het in het echt is, ook zolang de app de grond nog vlak tekent. */
const grond = maakStraathoogte(plattegrond.station, 1);
const { navigatie, straat, begin } = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: [] }, grond);
const wie = { stand: () => ({ x: 0, y: 300, z: 0, hoek: 0 }), bezig: () => 'vliegen' as const, onderweg: () => false, verplaats: () => {} };

straat.leg(pakUit(station.grond as unknown as IngepakteGrond) as Grond);
for (let i = 0; i < 1e5 && !straat.ligt(); i++) straat.ververs(wie);

const laag: Plaats[] = [];
for (let x = -165; x <= 165; x += 15) {
  for (let z = -165; z <= 165; z += 15) {
    const vloer = navigatie.vloerBij({ x, y: grond(x, z), z });
    if (grond(x, z) < -0.8 && vloer?.id.startsWith('stoep:')) laag.push({ x, y: vloer.hoogte(x, z), z });
  }
}

test('de stoep ligt overal waar de grond ligt', () => {
  expect(laag.length).toBeGreaterThan(10);
  for (const { x, y, z } of laag) expect(y).toBeCloseTo(grond(x, z), 5);
});

test('je loopt van het station naar beneden, en je voeten blijven op de grond', () => {
  const doelen = laag.filter((_, i) => i % 4 === 0).filter((plek) => navigatie.route(begin, plek, { metKaart: true }));
  expect(doelen.length).toBeGreaterThan(3);
  for (const doel of doelen) {
    const loper = beginRoute(begin, navigatie.route(begin, doel, { metKaart: true })!, 3);
    for (let i = 0; i < 4000 && Math.hypot(loper.plek.x - doel.x, loper.plek.z - doel.z) > 0.3; i++) {
      volgRoute(navigatie, loper, 0.1);
      const { x, y, z } = loper.plek;
      if (navigatie.vloerBij(loper.plek)?.soort === 'straat') expect(y - grond(x, z)).toBeGreaterThan(-STOEPRAND_M - 0.01);
    }
    expect(Math.hypot(loper.plek.x - doel.x, loper.plek.z - doel.z)).toBeLessThan(0.4);
    expect(loper.plek.y).toBeCloseTo(doel.y, 1);
  }
});

test('een bankje op lage grond houdt je tegen, en landen doe je op de grond', () => {
  const { x, y, z } = laag.find((plek) => Math.abs(navigatie.stap(plek, 1.5, 0).x - plek.x - 1.5) < 0.01)!;
  straat.zetSpullen([{ vlak: [[x + 0.8, z - 1], [x + 1.4, z - 1], [x + 1.4, z + 1], [x + 0.8, z + 1]], van: 0, tot: 0.9 }]);
  for (let i = 0; i < 20; i++) straat.ververs(wie);
  expect(navigatie.stap({ x, y, z }, 1.5, 0).x).toBeLessThan(x + 0.7);
  // De eerste landingsplekken zijn die van het station; die op straat komen als alles er ligt.
  const landing = () => straat.landing({ x, y: 40, z });
  const vlakbij = (plek: Plaats | null) => plek !== null && Math.hypot(plek.x - x, plek.z - z) < 40;
  for (let i = 0; i < 1e5 && !vlakbij(landing()); i++) straat.ververs(wie);
  const plek = landing()!;
  expect(vlakbij(plek)).toBe(true);
  // Gras en erven liggen een haar lager dan de stoep.
  expect(Math.abs(plek.y - grond(plek.x, plek.z))).toBeLessThan(0.01);
});
