import type { Treinplan } from '../plan/typen';
import type { Romp } from '../treinGeometrie';
import type { Front } from '../treinvorm';
import { kleur, type Bouwer } from './bouwer';

const WIT = kleur('#fff6dc', 5);
const ROOD = kleur('#ff1a1a', 3);
const WAARSCHUWING = kleur('#ff3b1f', 3);
const TREDE = kleur('#a5aab0');
const RAND = kleur('#f2c200');

/** Wit voor en rood achter, alleen op de uiteinden van de hele trein. */
export function bouwFrontlampen(uit: Bouwer, romp: Romp, { lampen }: Front, eerste: boolean, laatste: boolean) {
  for (const achter of [false, true]) {
    if (achter ? !laatste : !eerste) continue;
    for (const kant of [-1, 1]) {
      const [links, rechts] = [kant * 0.85 - 0.14, kant * 0.85 + 0.14];
      const vorm = romp.frontvlak((langs, opzij, hoogte) => [langs, hoogte, opzij], 0, achter, links, rechts, lampen, lampen + 0.16);
      uit.neemOver(vorm, achter ? ROOD : WIT);
    }
  }
}

/** Rode lampjes boven de deuren, buiten en binnen. Ze branden alleen als de deuren bewegen. */
export function bouwDeurlampen(uit: Bouwer, romp: Romp, plan: Treinplan) {
  for (const { van, tot, boven } of plan.deuren) {
    const midden = (van + tot) / 2;
    for (const kant of [-1, 1]) {
      uit.beweeg = [0, 0, kant];
      const wand = romp.breedteOp(midden, boven + 0.09);
      uit.doos([midden, boven + 0.09, kant * (wand + 0.012)], [0.34, 0.03, 0.05], WAARSCHUWING);
      uit.doos([midden, boven - 0.03, kant * (wand - 0.13)], [0.34, 0.03, 0.05], WAARSCHUWING);
    }
  }
  uit.beweeg = [0, 0, 0];
}

/** Uitschuiftrede die de kier naar het perron overbrugt; dicht zit hij in de bak. */
export function bouwTreden(uit: Bouwer, plan: Treinplan, perron: number) {
  for (const { van, tot, onder } of plan.deuren) {
    const [midden, breed] = [(van + tot) / 2, tot - van - 0.08];
    const hoogte = Math.min(onder - 0.05, perron + 0.03);
    for (const kant of [-1, 1]) {
      uit.beweeg = [0, kant * 0.28, kant];
      uit.doos([midden, hoogte - 0.015, kant * 1.24], [breed, 0.26, 0.03], TREDE);
      uit.doos([midden, hoogte + 0.002, kant * 1.355], [breed, 0.03, 0.006], RAND);
    }
  }
  uit.beweeg = [0, 0, 0];
}
