import { effen, type Wand } from './wand';
import type { Kleur } from '../typen';

const HARDSTEEN: Kleur = [128, 130, 130];
/** Hoogte en diepte van een trede. De voordeur begint op twee treden; `glsl/gevel.ts` tekent hem op dezelfde hoogte. */
const [HOOG_M, DIEP_M] = [0.17, 0.27];
export const DEURDREMPEL_M = HOOG_M * 2;

/** Twee treden van hardsteen voor de deur: 16 driehoeken. */
export function zetStoep(wand: Wand, gebouw: number, vak: number, ramen: number) {
  const maat = wand.breed / ramen;
  const midden = (vak + 0.5) * maat;
  const steen = effen(gebouw, HARDSTEEN, 'stuc');
  for (const [trede, half] of [[1, 0.72], [2, 0.62]] as const) {
    const breed = Math.min(half, maat / 2);
    wand.blok([midden - breed, HOOG_M * (trede - 1), 0], [midden + breed, HOOG_M * trede, DIEP_M * (3 - trede)], steen);
  }
}
