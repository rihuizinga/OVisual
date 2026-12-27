import type { Vloer } from '../../../wereld/typen';
import type { Punt } from '../../../spoor/spoorpad';
import { ligtBinnen } from '../../basis/vlakzoeker';

/** Vanaf deze diepte ligt een helling onder de straat; hoger loop je gewoon op de stoep. */
export const STRAAT_Y = -0.02;
/** Tot deze diepte is er te weinig ruimte boven je hoofd en blijft de straat open. Dieper ligt er een dak op. */
export const DAK_Y = -3;
const SCHUIN_M = 0.15;
const STAP_M = 0.5;
const MIN_M2 = 0.05;

/** Loopt deze gang schuin van onder de grond omhoog, of ligt hij ondiep onder de straat? */
export function isHelling({ soort, vlak, hoogte }: Vloer): boolean {
  if (soort !== 'gang') return false;
  const ys = vlak.map((punt) => hoogte(...punt));
  const [laag, hoog] = [Math.min(...ys), Math.max(...ys)];
  return laag < STRAAT_Y - 0.05 && hoog > DAK_Y && (hoog - laag > SCHUIN_M || hoog < STRAAT_Y);
}

/** Knipt lange randen op. Aan het begin en het eind van een pad is de vloer even vlak; over de hele rand rekenen klopt dan niet. */
const verfijn = (vlak: readonly Punt[]) => vlak.flatMap((a, i): Punt[] => {
  const b = vlak[(i + 1) % vlak.length]!;
  const delen = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STAP_M));
  return Array.from({ length: delen }, (_, k): Punt => [a[0] + ((b[0] - a[0]) * k) / delen, a[1] + ((b[1] - a[1]) * k) / delen]);
});

/** Het deel van een vloer tussen twee hoogtes. */
export function snijOpHoogte({ vlak, hoogte }: Pick<Vloer, 'vlak' | 'hoogte'>, van: number, tot: number): Punt[] {
  const kap = (punten: readonly Punt[], binnen: (y: number) => boolean, grens: number) => punten.flatMap((a, i): Punt[] => {
    const b = punten[(i + 1) % punten.length]!;
    const [ya, yb] = [hoogte(...a), hoogte(...b)];
    if (binnen(ya) === binnen(yb)) return binnen(ya) ? [a] : [];
    const deel = (grens - ya) / (yb - ya);
    const snede: Punt = [a[0] + (b[0] - a[0]) * deel, a[1] + (b[1] - a[1]) * deel];
    return binnen(ya) ? [a, snede] : [snede];
  });
  const uit = kap(kap(verfijn(vlak), (y) => y >= van, van), (y) => y <= tot, tot);
  const vlakte = Math.abs(uit.reduce((som, [x, z], i) => {
    const [p, q] = uit[(i + 1) % uit.length]!;
    return som + x * q - p * z;
  }, 0)) / 2;
  return vlakte < MIN_M2 ? [] : uit;
}

/**
 * Geeft de helling die binnen deze vier hoeken loopt haar echte omtrek; de kaart kent alleen de looplijn. Losse stukjes pad die bovenaan
 * nog net onder de straat duiken, gaan in die omtrek op.
 */
export function metOmtrek(vloeren: readonly Vloer[], omtrek: readonly Punt[]): Vloer[] {
  return vloeren.flatMap((vloer): Vloer[] => {
    const midden = [0, 1].map((k) => vloer.vlak.reduce((som, punt) => som + punt[k]!, 0) / vloer.vlak.length) as unknown as Punt;
    if (!isHelling(vloer) || !ligtBinnen(midden, omtrek)) return [vloer];
    return Math.min(...vloer.vlak.map((punt) => vloer.hoogte(...punt))) < DAK_Y ? [{ ...vloer, vlak: [...omtrek] }] : [];
  });
}

/** Openingen in de straat boven elke helling die omhoog komt, zover er geen dak op past. */
export const hellinggaten = (vloeren: readonly Vloer[]): Punt[][] =>
  vloeren.filter(isHelling).map((vloer) => snijOpHoogte(vloer, DAK_Y, STRAAT_Y)).filter((vlak) => vlak.length > 2);
