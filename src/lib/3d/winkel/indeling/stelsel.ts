import type { Punt } from '../../spoor/spoorpad';
import type { Stand } from '../../wereld/typen';
import type { Meubel, Zijdeur } from './typen';

type Kader = Pick<Meubel, 'x' | 'z' | 'hoek'>;

/** Van een plek in een meubel (naar rechts voor wie ervoor staat, en naar voren) naar een plek in de winkel. */
export function inWinkel({ x, z, hoek }: Kader, rechts: number, voor: number): Punt {
  const [s, c] = [Math.sin(hoek), Math.cos(hoek)];
  return [x - c * rechts + s * voor, z - s * rechts - c * voor];
}

/** Hoek waarmee three.js een meubel draait dat naar +z kijkt. */
export const draaiing = (hoek: number) => Math.PI - hoek;

/** Staan voor een meubel, met je gezicht ernaartoe. */
export function staVoor(meubel: Kader, rechts: number, voor: number): Stand {
  const [x, z] = inWinkel(meubel, rechts, voor);
  return { x, y: 0, z, hoek: meubel.hoek + Math.PI };
}

export function vlakVan(meubel: Meubel, [links, rechts]: readonly [number, number], [van, tot]: readonly [number, number]): Punt[] {
  return [inWinkel(meubel, links, van), inWinkel(meubel, rechts, van), inWinkel(meubel, rechts, tot), inWinkel(meubel, links, tot)];
}

export const [NAAR_VOREN, NAAR_LINKS, NAAR_RECHTS, NAAR_ACHTER] = [Math.PI, -Math.PI / 2, Math.PI / 2, 0] as const;

/** De rechterwand is hier dicht: in twee stukken als er een deur in zit. */
export const dichteStukken = (diep: number, zijdeur?: Pick<Zijdeur, 'van' | 'tot'>): (readonly [van: number, tot: number])[] =>
  (zijdeur ? [[0, zijdeur.van] as const, [zijdeur.tot, diep] as const].filter(([van, tot]) => tot - van > 0.05) : [[0, diep]]);
