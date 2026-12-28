import type { Kleur } from '../typen';
import { effen, type Wand } from './wand';

const CREME: Kleur = [214, 208, 190];
const GROEN: Kleur = [38, 56, 46];

/** Houten lijst die echt naar voren steekt, in twee stappen. Op een smal, laag huis is hij dunner. */
export function zetKroonlijst(wand: Wand, gebouw: number, goot: number, zaad: number) {
  const verf = effen(gebouw, zaad < 205 ? CREME : GROEN, 'stuc');
  const maat = Math.min(1, 0.55 + goot / 22);
  wand.blok([0, goot - 0.42 * maat, 0], [wand.breed, goot - 0.14 * maat, 0.13 * maat], verf, true);
  wand.blok([0, goot - 0.14 * maat, 0], [wand.breed, goot + 0.05, 0.36 * maat], verf, true);
}
