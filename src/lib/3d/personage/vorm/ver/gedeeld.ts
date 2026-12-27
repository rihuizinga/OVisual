import { zuil, type Snit } from '../../kleding/snit';
import type { Bouwsel } from '../bouwsel';
import { beenpunt } from '../lijf';
import { omhul } from '../mantel';
import { weegBeen, weegPand } from '../skelet';
import { STOF } from '../stof';
import { glij, type Veld, type V3 } from '../veld';

export const BUITEN: Snit = {
  dik: 0.02,
  zoom: 0.87,
  wijd: (y) => [0.176 - 0.01 * glij(0.9, 1.2, y), 0.126 - 0.01 * glij(0.9, 1.2, y)],
  plooien: 0,
};
const BEENMAAT = [
  [0.05, 0.054],
  [0.3, 0.063],
  [0.5, 0.064],
  [0.8, 0.092],
  [0.93, 0.095],
] as const;

/** Een korte mouw houdt boven de elleboog op. */
export const arm = (langs: number) => (langs > 0.24 ? STOF.onderarm : STOF.mouw);

export function benen(bouw: Bouwsel, kolommen: number, rijen: number, dikker = 1) {
  const been = beenpunt(BEENMAAT.map(([y, dik]) => [y, dik * dikker] as const), 0.93, 0.05);
  const punt = (u: number, v: number): V3 => {
    const [x, y, z] = been(u, v);
    return [Math.max(0.003, x), y, z];
  };
  bouw.lap(
    { kolommen, rijen, punt },
    { stof: (_, v) => (v > 0.42 ? STOF.onderbeen : STOF.broek), weeg: weegBeen, beide: true, groei: 0.8 },
  );
}

/** Wijde onderkant: een lange jas, of een rok of jurk. */
export function klok(bouw: Bouwsel, deel: number, stof: number, zoom: number, wijd: number, [kolommen, rijen]: readonly [number, number]) {
  const veld: Veld = zuil((y) => [0.158 + wijd * glij(1.05, zoom, y), 0.112 + wijd * glij(1.05, zoom, y)], 1.2);
  const punt = omhul({ veld, midden: [0, 1.0, 0.008], tot: zoom, koepel: 0.001, ver: 0.42 });
  bouw.lap({ kolommen, rijen, punt }, { stof, deel, weeg: weegPand, wapper: ([, y]) => glij(1.0, zoom, y) });
}
