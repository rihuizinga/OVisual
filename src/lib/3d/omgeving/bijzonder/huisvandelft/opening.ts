import { OPENINGEN } from './maten';
import type { Gevelnaam } from './typen';

/** Een stuk van de bovenrand van een opening, in kolommen langs de gevel en meters hoog. */
export interface Randstuk {
  van: readonly [kolom: number, y: number];
  tot: readonly [kolom: number, y: number];
}

/** Bovenranden van alle openingen in een gevel, van links naar rechts. */
export const randenVan = (gevel: Gevelnaam): Randstuk[] => OPENINGEN.filter((opening) => opening.gevel === gevel)
  .flatMap(({ profiel }) => profiel.slice(1).map((tot, i) => ({ van: profiel[i]!, tot })));

const opKolom = ({ van, tot }: Randstuk, kolom: number) => van[1] + ((tot[1] - van[1]) * (kolom - van[0])) / (tot[0] - van[0]);

/** Hoogte van de opening op deze plek; nul als er geen opening is. */
export function openingshoogte(gevel: Gevelnaam, kolom: number): number {
  const stuk = randenVan(gevel).find(({ van, tot }) => kolom > van[0] && kolom < tot[0]);
  return stuk ? opKolom(stuk, kolom) : 0;
}

/** Waar loopt een regel op deze hoogte door? Stukken in kolommen; in een opening valt hij weg. */
export function regelstukken(gevel: Gevelnaam, y: number, [begin, eind]: readonly [number, number]): [number, number][] {
  const randen = randenVan(gevel);
  const knippen = randen.flatMap(({ van, tot }) => {
    const deel = (y - van[1]) / (tot[1] - van[1]);
    return deel > 0 && deel < 1 ? [van[0], tot[0], van[0] + (tot[0] - van[0]) * deel] : [van[0], tot[0]];
  });
  const plekken = [begin, ...[...new Set(knippen)].filter((k) => k > begin && k < eind).sort((a, b) => a - b), eind];
  const uit: [number, number][] = [];
  plekken.slice(1).forEach((tot, i) => {
    const van = plekken[i]!;
    if (tot - van < 1e-6 || openingshoogte(gevel, (van + tot) / 2) >= y) return;
    const vorig = uit.at(-1);
    if (vorig && Math.abs(vorig[1] - van) < 1e-6) vorig[1] = tot;
    else uit.push([van, tot]);
  });
  return uit;
}
