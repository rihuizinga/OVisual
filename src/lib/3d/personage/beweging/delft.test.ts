import { expect, test } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import kaart from '../../station/delft/testkaart.json';
import { bouwStationsplaats } from '../../wereld/plaats/stationsplaats';
import type { Vloer } from '../../wereld/typen';
import { BAL_Z, BOT, HEUP, HIEL_Z } from '../vorm/skelet';
import { maakBeweger, type Personagehouding } from './beweger';
import { plekVan } from './botten';

const SEC = 1 / 60;
const drager = {
  schaal: 1,
  hoofd: 1,
  oud: false,
  koffer: false,
  stok: false,
  inHand: 'niets' as const,
};
const uit = new Float32Array(600);
type Punt = readonly [number, number];

const { wereld, navigatie } = bouwStationsplaats({
  code: 'DT',
  naam: 'Delft',
  plattegrond: kaart as unknown as Plattegrond,
  voorzieningen: [],
});

/** Midden van de korte kanten van een trap: van het ene eind naar het andere. */
function eindenVan({ vlak }: Vloer): [Punt, Punt] {
  const [a, b, c, d] = vlak as unknown as [Punt, Punt, Punt, Punt];
  const half = (p: Punt, q: Punt): Punt => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const lang = Math.hypot(b[0] - a[0], b[1] - a[1]) > Math.hypot(c[0] - b[0], c[1] - b[1]);
  return lang ? [half(a, d), half(b, c)] : [half(a, b), half(c, d)];
}

/** Hiel en bal van beide voeten. */
const steunpunten = () =>
  [BOT.voetL, BOT.voetR].flatMap((bot, i) => [HIEL_Z, BAL_Z].map((z) => plekVan(bot, (i === 0 ? -1 : 1) * HEUP[0], 0, z)));

/** Loopt een echte trap af en meet hoeveel beelden een voet in een trede steekt, en hoe ver voeten zweven en schuiven. */
function loop(vloer: Vloer, omgekeerd: boolean, snelheid: number) {
  const einden = eindenVan(vloer);
  const [van, naar] = omgekeerd ? [einden[1], einden[0]] : einden;
  const lengte = Math.hypot(naar[0] - van[0], naar[1] - van[1]);
  const [vx, vz] = [(naar[0] - van[0]) / lengte, (naar[1] - van[1]) / lengte];
  const beweger = maakBeweger(0.3);
  const h: Personagehouding = {
    x: 0,
    y: 0,
    z: 0,
    hoek: Math.atan2(vx, -vz),
    gebaar: 'lopen',
    snelheid,
  };
  const uitslag = { inTrede: 0, zweeft: 0, glijdt: 0 };
  let vorige = steunpunten();
  for (let weg = 0.1; weg < lengte - 0.1; weg += snelheid * SEC) {
    [h.x, h.z] = [van[0] + vx * weg, van[1] + vz * weg];
    h.y = vloer.hoogte(h.x, h.z);
    const trap = navigatie.trapBij(h);
    expect(trap).not.toBeNull();
    h.trap = trap!;
    beweger.beweeg(h, SEC, drager, uit, 0);
    const nu = steunpunten();
    if (weg > 1) {
      const boven = nu.map(([x, y, z]) => y - trap!.hoogte(x, z));
      if (Math.min(...boven) < -0.02) uitslag.inTrede++;
      uitslag.zweeft = Math.max(uitslag.zweeft, Math.min(...boven.map(Math.abs)));
      uitslag.glijdt = Math.max(uitslag.glijdt, Math.min(...nu.map((p, i) => Math.hypot(...p.map((v, k) => v - vorige[i]![k]!)))));
    }
    vorige = nu;
  }
  return uitslag;
}

const trappen = wereld.vloeren.filter(({ id, trede }) => trede && /hal-1$|hal-west|3-4-noord/.test(id));

test('Delft heeft trappen en roltrappen met echte treden', () => {
  expect(trappen.map(({ soort }) => soort).sort()).toEqual(['roltrap', 'roltrap', 'trap', 'trap']);
});

test.each(
  trappen.flatMap((vloer) => [0.7, 1.35].flatMap((snelheid) => [false, true].map((om) => [vloer.id, snelheid, om, vloer] as const))),
)('in Delft staan de voeten op de treden: %s, %s m/s, omgekeerd %s', (_id, snelheid, omgekeerd, vloer) => {
  const { inTrede, zweeft, glijdt } = loop(vloer, omgekeerd, snelheid);
  // Alleen bij een bordes tikt een zwaaiende voet soms een rand aan, hooguit een tiende seconde.
  expect(inTrede).toBeLessThanOrEqual(6);
  expect(zweeft).toBeLessThan(0.012);
  expect(glijdt).toBeLessThan(0.005);
});
