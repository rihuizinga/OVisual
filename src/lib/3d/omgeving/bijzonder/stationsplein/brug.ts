import type { Punt } from '../../../spoor/spoorpad';
import { BRUG_HOGER, PEILHOOGTE } from '../../straat/typen';
import { legBalk, legVierhoek, type Bak, type Plek } from './bak';

/** Beide kanten van een brug, in dezelfde richting, in meters vanaf de zuidoosthoek van het Huis van Delft (BGT). */
interface Brug {
  kanten: readonly [readonly [Punt, Punt], readonly [Punt, Punt]];
  /** Zoveel hoger is het midden dan de uiteinden, gemeten in de hoogtekaart (AHN). */
  bolling: number;
}

/**
 * De brug naast het Huis van Delft: een dek met houten stroken en rood asfalt ertussen. In het echt ligt het midden 0,5 meter
 * hoger (AHN). De bolling blijft 0 tot de loopvloer hem volgt; anders zakken voeten door het dek.
 */
export const BOOGBRUG: Brug = {
  kanten: [[[-26.6, -99.7], [-34.5, -112.1]], [[-18.5, -101.6], [-26.4, -114]]], bolling: 0,
};
/** Midden van het dek. */
export const BRUGMIDDEN: Punt = [-26.5, -106.9];
/** De twee vlakke bruggen ernaast. Hun dek ligt al in de straat; hier komen de zijkant en het hek erbij. */
const VLAKKE_BRUGGEN: readonly Brug[] = [
  { kanten: [[[-11.5, -125.7], [-21.3, -118.7]], [[-15.4, -132.5], [-25.2, -125.6]]], bolling: 0 },
  { kanten: [[[-60.9, -115], [-74.1, -111.8]], [[-63.1, -106.3], [-74.6, -103.6]]], bolling: 0 },
];

const STUKKEN = 12;
const DEK_Y = PEILHOOGTE.laag + BRUG_HOGER;
/** Hout, rood asfalt, hout: breedtes gemeten op de luchtfoto. */
const STROKEN = [[0, 0.25, 'dek'], [0.25, 0.77, 'asfalt'], [0.77, 1, 'dek']] as const;
/** Hek: hoogte en afstanden geschat. Platte staanders met een leuning en twee dunne regels. */
const HEK = { hoog: 1.05, om: 1.2, regels: [0.35, 0.7] } as const;
const RAND_HOOG = 0.34;

const boog = (t: number) => 4 * t * (1 - t);
const tussen = (a: Punt, b: Punt, t: number): Punt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Hoogte die de boogbrug bij de straat optelt op een plek; nul naast de brug en aan de uiteinden. */
export function brugbolling([hx, hz]: Punt): (x: number, z: number) => number {
  const [[a, b], [c]] = BOOGBRUG.kanten;
  const [lx, lz, bx, bz] = [b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]];
  const deler = lx * bz - lz * bx;
  return (x, z) => {
    const [px, pz] = [x - hx - a[0], z - hz - a[1]];
    const [t, s] = [(px * bz - pz * bx) / deler, (lx * pz - lz * px) / deler];
    return t < 0 || t > 1 || s < 0 || s > 1 ? 0 : BOOGBRUG.bolling * boog(t);
  };
}

function legBrug(bak: Bak, { kanten, bolling }: Brug, [hx, hz]: Punt, metDek: boolean) {
  const y = (t: number) => DEK_Y + bolling * boog(t);
  const plek = (t: number, s: number, op = 0): Plek => {
    const [x, z] = tussen(tussen(...kanten[0], t), tussen(...kanten[1], t), s);
    return [x + hx, y(t) + op, z + hz];
  };
  const [[a, b], [c]] = kanten;
  const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const opzij: Plek = [c[0] - a[0], 0, c[1] - a[1]];
  const terug: Plek = [-opzij[0], 0, -opzij[2]];
  const stap = bolling ? 1 / STUKKEN : 1;
  for (let t = 0; t < 1 - 1e-6; t += stap) {
    const [van, tot, langs] = [t, t + stap, [t * lengte, (t + stap) * lengte]];
    if (metDek) {
      for (const [s, e, soort] of STROKEN) {
        legVierhoek(bak, [plek(van, s), plek(tot, s), plek(tot, e), plek(van, e)], soort, [0, 1, 0], langs);
      }
    }
    const onder = (t: number, s: number) => plek(t, s, -RAND_HOOG);
    legVierhoek(bak, [onder(van, 0), onder(tot, 0), onder(tot, 1), onder(van, 1)], 'staal', [0, -1, 0]);
    for (const [s, naar] of [[0, terug], [1, opzij]] as const) {
      legVierhoek(bak, [onder(van, s), onder(tot, s), plek(tot, s, 0.1), plek(van, s, 0.1)], 'staal', naar);
      legVierhoek(bak, [plek(van, s, 0), plek(tot, s, 0), plek(tot, s, 0.1), plek(van, s, 0.1)], 'staal', s ? terug : opzij);
    }
  }
  const palen = Math.round(lengte / HEK.om);
  for (const s of [0.008, 0.992]) {
    for (let i = 0; i <= palen; i++) {
      const [t, volgende] = [i / palen, (i + 1) / palen];
      legBalk(bak, plek(t, s), plek(t, s, HEK.hoog), [0.07, 0.015], 'staal', opzij);
      if (i === palen) continue;
      legBalk(bak, plek(t, s, HEK.hoog), plek(volgende, s, HEK.hoog), [0.06, 0.03], 'staal');
      for (const op of HEK.regels) legBalk(bak, plek(t, s, op), plek(volgende, s, op), [0.012, 0.03], 'staal');
    }
  }
}

export function legBruggen(bak: Bak, hoek: Punt) {
  legBrug(bak, BOOGBRUG, hoek, true);
  for (const brug of VLAKKE_BRUGGEN) legBrug(bak, brug, hoek, false);
}
