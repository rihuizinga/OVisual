import { Bouwsel } from '../../vorm/bouwsel';
import { streng } from '../../vorm/streng';
import { BOT, vast } from '../../vorm/skelet';
import type { V3 } from '../../vorm/veld';
import { STEEN } from '../steen';

const AF = { stof: STEEN, weeg: vast(BOT.borst) };
/** Midden van het boek voor de borst, met het gezicht naar -z, en hoe ver het voorover en opzij helt. */
const MIDDEN: V3 = [-0.02, 1.2, -0.3];
const [HELT, SCHEEF] = [1.2, -0.2];
/** Halve breedte van elke bladzijde en halve hoogte van het boek. */
const [BREED, HOOG] = [0.12, 0.105];
/** Hoe ver de helften naar elkaar toe staan. */
const OPEN = 0.42;

/** Van het boek naar het lijf: `a` is opzij, `b` van de lezer af, `c` boven de bladzijden. */
export function opBoek(a: number, b: number, c: number): V3 {
  const [cs, ss] = [Math.cos(SCHEEF), Math.sin(SCHEEF)];
  const [x, langs] = [a * cs - b * ss, a * ss + b * cs];
  const [ch, sh] = [Math.cos(HELT), Math.sin(HELT)];
  return [MIDDEN[0] + x, MIDDEN[1] + langs * sh + c * ch, MIDDEN[2] - langs * ch + c * sh];
}

/** Hoogte van de bladzijden: bol naast de rug en dun aan de zijkant. */
const blad = (a: number) => {
  const t = Math.abs(a) / BREED;
  // Half open: de helften staan als een V naar de lezer toe.
  return OPEN * Math.abs(a) + 0.006 + 0.02 * Math.sin(Math.PI * Math.min(1, t * 1.15) ** 0.55) + 0.012 * t;
};

/** Een open boek: twee bolle helften met een kaft eronder die rondom uitsteekt. */
export function boek(bouw: Bouwsel, vakken: number) {
  const doos = (half: number, hoog: number, boven: (a: number) => number, onder: (a: number) => number) => (u: number, v: number): V3 => {
    const a = (u * 2 - 1) * half;
    const [b, c] = [[-hoog, onder(a)], [-hoog, boven(a)], [hoog, boven(a)], [hoog, onder(a)], [-hoog, onder(a)]][Math.round(v * 4)]!;
    return opBoek(a, b!, u === 0 || u === 1 ? (boven(a) + onder(a)) / 2 : c!);
  };
  const kaft = (a: number) => OPEN * Math.abs(a);
  // Losse bladen die omhoog staan, elk iets schuiner dan het vorige.
  for (const [kant, op] of vakken > 4 ? ([[-1, 0.75], [1, 0.95], [1, 1.35]] as const) : []) {
    const breed = kant * BREED * (1.03 - op * 0.19);
    const vel = (u: number, v: number) => opBoek(breed * u, (v * 2 - 1) * HOOG + 0.012 * op, 0.012 + BREED * op * u ** 1.3);
    for (const keer of [false, true]) bouw.lap({ kolommen: 3, rijen: 1, punt: vel, plat: true, keer }, AF);
  }
  bouw.lap({ kolommen: vakken, rijen: 4, punt: doos(BREED, HOOG, blad, kaft), plat: true }, AF);
  const omslag = doos(BREED + 0.008, HOOG + 0.008, (a) => kaft(a) + 0.002, (a) => kaft(a) - 0.008);
  bouw.lap({ kolommen: 4, rijen: 4, punt: omslag, plat: true }, AF);
}

/** Ganzenveer, van de punt op de bladzijde schuin omhoog. */
export function veer(bouw: Bouwsel, punt: V3, rijen: number) {
  const [x, y, z] = punt;
  const vlag = (t: number) => (t < 0.35 ? 0 : 0.012 * Math.sin((Math.PI * (t - 0.35)) / 0.65));
  const lijn = (t: number): V3 => [x + 0.11 * t, y + 0.2 * t, z + 0.03 * t + 0.03 * t * t];
  streng(bouw, lijn, (t, hoek) => 0.0035 + vlag(t) * Math.abs(Math.cos(hoek)), [5, rijen], AF);
}
