import type { Treinplan } from '../plan/typen';
import type { Romp } from '../treinGeometrie';
import type { Front } from '../treinvorm';
import { kleur, type Bouwer } from './bouwer';

/** Geen echte kleuren, maar merktekens: het materiaal maakt er wit of rood van, naar de rijrichting. */
const [NEUS, STAART] = [[-1, 0, 0], [-2, 0, 0]] as const;
const GEEN = kleur('#000000');
const WAARSCHUWING = kleur('#ff3b1f', 3);
const TREDE = kleur('#a5aab0');
const RAND = kleur('#f2c200');

/** Lampen op de uiteinden van de hele trein: wit waar hij heen rijdt, rood aan de andere kant. */
export function bouwFrontlampen(uit: Bouwer, romp: Romp, { lampen }: Front, eerste: boolean, laatste: boolean) {
  for (const achter of [false, true]) {
    if (achter ? !laatste : !eerste) continue;
    for (const kant of [-1, 1]) {
      const [links, rechts] = [kant * 0.85 - 0.14, kant * 0.85 + 0.14];
      const vorm = romp.frontvlak((langs, opzij, hoogte) => [langs, hoogte, opzij], 0, achter, links, rechts, lampen, lampen + 0.16);
      uit.neemOver(vorm, achter ? STAART : NEUS);
    }
  }
}

/** Rode lampjes boven de deuren, buiten en binnen. Ze branden alleen als de deuren bewegen. */
export function bouwDeurlampen(uit: Bouwer, romp: Romp, plan: Treinplan) {
  for (const [nummer, { van, tot, boven }] of plan.deuren.entries()) {
    const midden = (van + tot) / 2;
    for (const kant of [-1, 1]) {
      uit.beweeg = [0, 0, uit.bijDeur(nummer, kant)];
      const wand = romp.breedteOp(midden, boven + 0.09);
      uit.doos([midden, boven + 0.09, kant * (wand + 0.012)], [0.34, 0.03, 0.05], WAARSCHUWING);
      uit.doos([midden, boven - 0.03, kant * (wand - 0.13)], [0.34, 0.03, 0.05], WAARSCHUWING);
    }
  }
  uit.beweeg = [0, 0, 0];
}

/** Uitschuiftrede die de kier naar het perron overbrugt; dicht zit hij in de bak. */
export function bouwTreden(uit: Bouwer, plan: Treinplan, perron: number) {
  for (const [nummer, { van, tot, onder }] of plan.deuren.entries()) {
    const [midden, breed] = [(van + tot) / 2, tot - van - 0.08];
    const hoogte = Math.min(onder - 0.05, perron + 0.03);
    for (const kant of [-1, 1]) {
      uit.beweeg = [0, kant * 0.28, uit.bijDeur(nummer, kant)];
      uit.doos([midden, hoogte - 0.015, kant * 1.24], [breed, 0.26, 0.03], TREDE);
      uit.doos([midden, hoogte + 0.002, kant * 1.355], [breed, 0.03, 0.006], RAND);
    }
  }
  uit.beweeg = [0, 0, 0];
}

/** Licht dat 's avonds op het perron valt: onder elk raam een zachte vlek, bij een deur een felle zodra die opengaat. */
export function bouwPerronlicht(uit: Bouwer, plan: Treinplan, perron: number) {
  const y = perron + 0.02;
  const vlek = ({ van, tot }: { van: number; tot: number }, kant: number, ver: number, kracht: number, deur: number | null) => {
    uit.beweeg = deur === null ? [0, 0, kant] : [1, 0, uit.bijDeur(deur, kant)];
    const licht = kleur('#ffffff', kracht);
    const uiteinde = deur === null ? GEEN : licht;
    const [bij, eind, uitloop] = [kant * 1.5, kant * ver, 0.35];
    uit.vlak([van - 0.1, y, bij], [tot + 0.1, y, bij], [tot + uitloop, y, eind], [van - uitloop, y, eind], licht, uiteinde);
  };
  for (const kant of [-1, 1]) {
    for (const raam of plan.ramen) vlek(raam, kant, 3.3, 0.3, null);
    plan.deuren.forEach((deur, i) => vlek(deur, kant, 4, 0.85, i));
  }
  uit.beweeg = [0, 0, 0];
}
