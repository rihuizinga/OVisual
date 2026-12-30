import type { Punt } from '../../../spoor/spoorpad';
import { legBalk, legVierhoek, type Bak, type Plek } from '../../../omgeving/bijzonder/stationsplein/bak';
import type { Vloer } from '../../../wereld/typen';
import { hoogteOp, type Loop } from '../../verticaal/helling';
import { traptrede, verdeel } from '../../verticaal/trede';
import { padY } from './lijn';
import { TRAP } from './vlakken';

/** De trap van de zuidelijke brug naar het pad. Plek en lengte staan op de kaart; de treden en de twee bordessen zijn geschat. */
const midden = (deel: 0 | 1): Punt => [(TRAP.gebouw[deel][0] + TRAP.pad[deel][0]) / 2, (TRAP.gebouw[deel][1] + TRAP.pad[deel][1]) / 2];
const [BOVEN, ONDER] = [midden(0), midden(1)];
const LANG_M = Math.hypot(ONDER[0] - BOVEN[0], ONDER[1] - BOVEN[1]);
const [LV, LU] = [(ONDER[0] - BOVEN[0]) / LANG_M, (ONDER[1] - BOVEN[1]) / LANG_M];
const HALF_M = 0.66;
const ONDER_Y = padY(ONDER[1]);
const DEEL_M = 1.7;
const LOOP: Loop = [
  [0, 0], [DEEL_M, ONDER_Y / 3], [(LANG_M - DEEL_M) / 2, ONDER_Y / 3], [(LANG_M + DEEL_M) / 2, (ONDER_Y * 2) / 3],
  [LANG_M - DEEL_M, (ONDER_Y * 2) / 3], [LANG_M, ONDER_Y],
];
const OVER_M = 0.4;

const weg = (v: number, u: number) => (v - BOVEN[0]) * LV + (u - BOVEN[1]) * LU;
/** `s` meter vanaf de bovenrand, `d` meter opzij; positief is naar het pad. */
const plekOp = (s: number, d: number): Punt => [BOVEN[0] + LV * s + LU * d, BOVEN[1] + LU * s - LV * d];

export const KADETRAP: Vloer = {
  id: 'kadetrap', soort: 'trap', laag: 'steen',
  vlak: [plekOp(-OVER_M, -HALF_M), plekOp(LANG_M + OVER_M, -HALF_M), plekOp(LANG_M + OVER_M, HALF_M), plekOp(-OVER_M, HALF_M)],
  hoogte: (v, u) => hoogteOp(LOOP, weg(v, u)),
  trede: (v, u) => traptrede(LOOP, weg(v, u)),
};

/** Vlakke stukken van boven naar beneden: elke trede en elk bordes. */
function treden(): { van: number; tot: number; y: number }[] {
  return LOOP.slice(1).flatMap((tot, i) => {
    const van = LOOP[i]!;
    if (van[1] === tot[1]) return [{ van: van[0], tot: tot[0], y: tot[1] }];
    const { aantal, diep, hoog } = verdeel(van, tot);
    return Array.from({ length: aantal }, (_, k) => ({ van: van[0] + k * diep, tot: van[0] + (k + 1) * diep, y: van[1] - (k + 1) * hoog }));
  });
}

export function legTrap(bak: Bak) {
  const breed = HALF_M + 0.06;
  const op = (s: number, d: number, y: number): Plek => {
    const [v, u] = plekOp(s, d);
    return [v, y, u];
  };
  let boven = 0;
  for (const { van, tot, y } of treden()) {
    legVierhoek(bak, [op(van, -breed, y), op(tot, -breed, y), op(tot, breed, y), op(van, breed, y)], 'beton', [0, 1, 0]);
    legVierhoek(bak, [op(van, -breed, y), op(van, breed, y), op(van, breed, boven), op(van, -breed, boven)], 'beton', [LV, 0, LU]);
    const voet = (s: number) => padY(plekOp(s, breed)[1]) - 0.1;
    const zijkant: [Plek, Plek, Plek, Plek] = [op(van, breed, voet(van)), op(tot, breed, voet(tot)), op(tot, breed, y), op(van, breed, y)];
    if (y > voet(tot)) legVierhoek(bak, zijkant, 'baksteen', [LU, 0, -LV], [van, tot]);
    boven = y;
  }
  for (const d of [-breed + 0.08, breed - 0.06]) LOOP.slice(1).forEach(([s, y], i) => {
    const [vorige, hoog] = LOOP[i]!;
    legBalk(bak, op(vorige, d, hoog + 0.95), op(s, d, y + 0.95), [0.05, 0.05], 'chroom');
    legBalk(bak, op(s, d, y), op(s, d, y + 0.95), [0.05, 0.05], 'chroom');
  });
}

/** Aan de kant van het pad stap je er niet op. */
export const TRAPRAND: Punt[] = [
  plekOp(0, HALF_M + 0.02), plekOp(LANG_M - 0.3, HALF_M + 0.02), plekOp(LANG_M - 0.3, HALF_M + 0.1), plekOp(0, HALF_M + 0.1),
];
/** De boven- en onderrand van de trap, om hem te vinden. */
export const TRAPEINDEN = [
  { id: 'kadetrap-boven', eind: 'boven', plek: plekOp(0, 0), y: 0 },
  { id: 'kadetrap-onder', eind: 'onder', plek: plekOp(LANG_M, 0), y: ONDER_Y },
] as const;
export const TRAPVOET_Y = ONDER_Y;
