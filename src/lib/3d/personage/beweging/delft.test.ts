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
function loop(vloer: Vloer, omgekeerd: boolean, snelheid: number, draait = false, schaal = 1, eigen = 0.3) {
  const einden = eindenVan(vloer);
  const [van, naar] = omgekeerd ? [einden[1], einden[0]] : einden;
  const lengte = Math.hypot(naar[0] - van[0], naar[1] - van[1]);
  const [vx, vz] = [(naar[0] - van[0]) / lengte, (naar[1] - van[1]) / lengte];
  const beweger = maakBeweger(eigen);
  const h: Personagehouding = {
    x: 0,
    y: 0,
    z: 0,
    hoek: Math.atan2(vx, -vz),
    gebaar: snelheid ? 'lopen' : 'staan',
    snelheid,
  };
  const uitslag = { inTrede: 0, halverwege: 0, zweeft: 0, zweeftHalverwege: 0, glijdt: 0, schokt: 0 };
  // Op een draaiende roltrap ligt een voet stil als hij even hard gaat als de band.
  const band = draait ? vloer.stroom![0] * vx + vloer.stroom![1] * vz : 0;
  let vorige = steunpunten();
  let [vorig, daarvoor] = [NaN, NaN];
  for (let weg = 0.1; weg < lengte - 0.1; weg += (snelheid + band) * SEC) {
    if (draait) wereld.ververs(SEC, h);
    [h.x, h.z] = [van[0] + vx * weg, van[1] + vz * weg];
    h.y = vloer.hoogte(h.x, h.z);
    const trap = navigatie.trapBij(h);
    expect(trap).not.toBeNull();
    h.trap = trap!;
    beweger.beweeg(h, SEC, { ...drager, schaal }, uit, 0);
    const nu = steunpunten();
    if (weg > 1) {
      const boven = nu.map(([x, y, z]) => y - trap!.hoogte(x, z));
      if (Math.min(...boven) < -0.02) {
        uitslag.inTrede++;
        if (weg > 4 && weg < lengte - 4) uitslag.halverwege++;
      }
      const los = Math.min(...boven.map(Math.abs));
      uitslag.zweeft = Math.max(uitslag.zweeft, los);
      if (weg > 4 && weg < lengte - 4) uitslag.zweeftHalverwege = Math.max(uitslag.zweeftHalverwege, los);
      const schuift = nu.map(([x, , z], i) => Math.hypot(x - vorige[i]![0] - vx * band * SEC, z - vorige[i]![2] - vz * band * SEC));
      uitslag.glijdt = Math.max(uitslag.glijdt, Math.min(...schuift));
    }
    const hoofd = plekVan(BOT.hoofd, 0, 1.6, 0)[1];
    if (weg > 1.2) uitslag.schokt = Math.max(uitslag.schokt, Math.abs(hoofd - 2 * vorig + daarvoor));
    [daarvoor, vorig, vorige] = [vorig, hoofd, nu];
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

const omhoog = (vloer: Vloer, omgekeerd: boolean) => {
  const [van, naar] = eindenVan(vloer);
  return vloer.hoogte(...naar) > vloer.hoogte(...van) !== omgekeerd;
};
/** Van elke soort één: naar de hal of naar het perron, omhoog of omlaag. */
const DRAAIEND = new Map(
  wereld.vloeren
    .filter(({ stroom, trede }) => stroom && trede)
    .map((vloer) => {
      const [van, naar] = eindenVan(vloer);
      const omgekeerd = vloer.stroom![0] * (naar[0] - van[0]) + vloer.stroom![1] * (naar[1] - van[1]) < 0;
      const naam = `${vloer.id.includes('hal') ? 'hal' : 'perron'} ${omhoog(vloer, omgekeerd) ? 'omhoog' : 'omlaag'}`;
      return [naam, { vloer, omgekeerd }] as const;
    }),
);

test('er zijn roltrappen omhoog en omlaag', () => {
  expect([...DRAAIEND.keys()].join()).toMatch(/omhoog/);
  expect([...DRAAIEND.keys()].join()).toMatch(/omlaag/);
});

test.each([...DRAAIEND].flatMap(([naam, r]) => [0, 0.7, 1.35].map((snelheid) => [naam, snelheid, r] as const)))(
  'op een draaiende roltrap (%s) gaan de voeten met de treden mee, bij %s m/s',
  (_naam, snelheid, { vloer, omgekeerd }) => {
    const { inTrede, halverwege, zweeft, zweeftHalverwege, glijdt } = loop(vloer, omgekeerd, snelheid, true);
    expect(halverwege).toBeLessThanOrEqual(20);
    expect(zweeftHalverwege).toBeLessThan(0.03);
    // Bij de uiteinden komen de treden uit de vloer en verandert het blad onder een staande voet. Dat klopt nog niet
    // helemaal: gemeten over twintig beginstanden hooguit 58 beelden in een rand en 19 cm los.
    expect(inTrede).toBeLessThan(70);
    expect(zweeft).toBeLessThan(0.1);
    expect(glijdt).toBeLessThan(0.015);
  },
);

test.each(trappen.flatMap((vloer) => [0.7, 1.5, 4.2].flatMap((v) => [false, true].map((om) => [vloer.id, v, om, vloer] as const))))(
  'op %s blijft het hoofd rustig bij %s m/s (omgekeerd: %s)',
  (_id, snelheid, omgekeerd, vloer) => {
    // Voorheen dook het lijf bij elke trede tot 30 cm omlaag, met schokken tot 25 cm per beeld.
    expect(loop(vloer, omgekeerd, snelheid).schokt).toBeLessThan(snelheid > 2 ? 0.05 : 0.035);
  },
);

test('ook een kind rent een trap op en af zonder schokken', () => {
  // Voor kinderbenen is dit nog anderhalf keer zo hard, dus mag het hoofd iets meer bewegen dan bij een volwassene.
  for (const vloer of trappen) for (const om of [false, true]) expect(loop(vloer, om, 4.2, false, 0.72).schokt).toBeLessThan(0.06);
});

test.each([...DRAAIEND])('stilstaan op een draaiende roltrap (%s) gaat ook bij de uiteinden zonder schok', (_naam, r) => {
  // Voorheen sprong het lijf hier 9 tot 17 cm in één beeld, en stak een voet tot 34 beelden in een trede.
  for (const eigen of [0.05, 0.3, 0.55, 0.8]) {
    const { inTrede, zweeft, schokt } = loop(r.vloer, r.omgekeerd, 0, true, 1, eigen);
    expect(inTrede).toBeLessThanOrEqual(2);
    expect(zweeft).toBeLessThan(0.02);
    expect(schokt).toBeLessThan(0.055);
  }
});
