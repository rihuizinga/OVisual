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
  const uitslag = { inTrede: 0, zweeft: 0, zweeftHalverwege: 0, glijdt: 0, schokt: 0 };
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
      if (Math.min(...boven) < -0.02) uitslag.inTrede++;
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
  // Wie vlug loopt, tilt na een bordes soms een hiel op vlak voordat de andere voet staat.
  expect(zweeft).toBeLessThan(snelheid > 1 ? 0.025 : 0.012);
  expect(glijdt).toBeLessThan(snelheid > 1 ? 0.006 : 0.005);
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

/** Zo hard gaat iemand op een roltrap: wandelen, stevig lopen en rennen met de band mee, en ertegenin zwoegen. */
const TEMPO = [0.7, 1.35, 4.2, -1.7];
test.each([...DRAAIEND].flatMap(([naam, r]) => TEMPO.map((snelheid) => [naam, snelheid, r] as const)))(
  'op een draaiende roltrap (%s) gaan de voeten met de treden mee, ook bij de uiteinden, bij %s m/s',
  (_naam, snelheid, { vloer, omgekeerd }) => {
    const rent = snelheid > 2;
    for (const eigen of [0.075, 0.325, 0.575, 0.825]) {
      const uitslag = loop(vloer, omgekeerd !== snelheid < 0, Math.abs(snelheid), true, 1, eigen);
      const { inTrede, zweeft, zweeftHalverwege, glijdt, schokt } = uitslag;
      // Voorheen stak een voet tot 61 beelden tot 29 cm diep in een trede, zweefde hij 20 cm en dook het lijf 40 cm.
      expect(inTrede).toBeLessThanOrEqual(rent ? 10 : 2);
      expect(schokt).toBeLessThan(rent ? 0.055 : 0.045);
      // Wie rent, is tussen twee stappen met beide voeten los.
      if (rent) continue;
      expect(zweeft).toBeLessThan(0.08);
      expect(zweeftHalverwege).toBeLessThan(0.01);
      expect(glijdt).toBeLessThan(0.015);
    }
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

/** Komt rennend aan, gaat de trap over en rent weer verder; geeft de laagste stand en de grootste schok van het hoofd. */
function renEroverheen(vloer: Vloer, omgekeerd: boolean, snelheid: number, draait: boolean, schaal: number, eigen: number) {
  const einden = eindenVan(vloer);
  const [van, naar] = omgekeerd ? [einden[1], einden[0]] : einden;
  const lengte = Math.hypot(naar[0] - van[0], naar[1] - van[1]);
  const [vx, vz] = [(naar[0] - van[0]) / lengte, (naar[1] - van[1]) / lengte];
  const band = draait ? vloer.stroom![0] * vx + vloer.stroom![1] * vz : 0;
  const h: Personagehouding = { x: 0, y: 0, z: 0, hoek: Math.atan2(vx, -vz), gebaar: 'lopen', snelheid: 7 };
  const beweger = maakBeweger(eigen);
  let [laagst, schokt, vorig, daarvoor] = [Infinity, 0, NaN, NaN];
  for (let weg = -5; weg < lengte + 4; ) {
    const erop = weg > 0 && weg < lengte;
    h.snelheid = erop ? snelheid : 7;
    weg += (h.snelheid + (erop ? band : 0)) * SEC;
    [h.x, h.z] = [van[0] + vx * weg, van[1] + vz * weg];
    const binnen = Math.min(lengte - 0.01, Math.max(0.01, weg));
    h.y = vloer.hoogte(van[0] + vx * binnen, van[1] + vz * binnen);
    if (draait) wereld.ververs(SEC, h);
    h.trap = navigatie.trapBij(h) ?? undefined;
    beweger.beweeg(h, SEC, { ...drager, schaal }, uit, 0);
    const hoofd = plekVan(BOT.hoofd, 0, 1.6, 0)[1];
    if (weg > -3) {
      laagst = Math.min(laagst, (hoofd - h.y) / schaal);
      schokt = Math.max(schokt, Math.abs(hoofd - 2 * vorig + daarvoor));
    }
    [daarvoor, vorig] = [vorig, hoofd];
  }
  return { laagst, schokt };
}

const OVERHEEN = [
  ...trappen.filter(({ stroom }) => !stroom).flatMap((vloer) => [false, true].map((om) => [vloer.id, 4.2, om, vloer, false] as const)),
  ...[...DRAAIEND].flatMap(([naam, { vloer, omgekeerd }]) =>
    [4.2, -1.7].map((v) => [naam, Math.abs(v), omgekeerd !== v < 0, vloer, true] as const),
  ),
];
test.each(OVERHEEN)('wie rennend aankomt, duikt niet in elkaar op %s bij %s m/s (omgekeerd: %s)', (_id, snelheid, om, vloer, draait) => {
  // Voorheen zakte het hoofd bij het opstappen van 1,57 naar 0,78 meter.
  for (const schaal of [1, 0.72]) {
    for (const eigen of [0.07, 0.32, 0.57, 0.82]) {
      const { laagst, schokt } = renEroverheen(vloer, om, snelheid, draait, schaal, eigen);
      expect(laagst).toBeGreaterThan(1.3);
      expect(schokt).toBeLessThan(0.075);
    }
  }
});
