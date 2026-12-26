import { klem } from '../../../rekenen/getal';

/** Een stuk van de baan onder de grond. `open` zegt aan welke kant de trein de tunnel in of uit rijdt; daar valt daglicht binnen. */
export interface Tunnelstuk {
  van: number;
  tot: number;
  open?: 'van' | 'tot';
}

export const [TUSSEN_LAMPEN_M, LAMP_Y] = [14, 3.4];
/** Zo ver schijnt een lamp over de wand. */
const VLEK_M = 2.3;
/** Zo ver komt het daglicht de tunnel in, en over deze afstand verschijnt je spiegelbeeld in de ruit. */
const [DAG_M, SCHEMER_M] = [28, 45];

/** Meters tot de uitgang; oneindig als de tunnel aan een station vastzit. */
const totUitgang = (langs: number, { van, tot, open }: Tunnelstuk) => (open ? Math.abs(langs - (open === 'van' ? van : tot)) : Infinity);

/** Licht van de lampen op een plek op de wand, van 0 tot 1. De eerste lamp hangt een halve tussenruimte na het begin. */
export function lamplicht(vanafBegin: number, y: number): number {
  const naast = Math.abs((((vanafBegin % TUSSEN_LAMPEN_M) + TUSSEN_LAMPEN_M) % TUSSEN_LAMPEN_M) - TUSSEN_LAMPEN_M / 2);
  return Math.exp(-(naast ** 2 + (y - LAMP_Y) ** 2) / (2 * VLEK_M ** 2));
}

/** Daglicht van 0 tot 1; het neemt vanaf de uitgang snel af. */
export const daglicht = (langs: number, stuk: Tunnelstuk) => Math.exp(-totUitgang(langs, stuk) / DAG_M);

/** Hoe donker het buiten de trein is: 0 in de open lucht, 1 diep in de tunnel. */
export function donkerBij(langs: number, tunnels: readonly Tunnelstuk[]): number {
  const stuk = tunnels.find(({ van, tot }) => langs > van && langs < tot);
  return stuk ? klem(totUitgang(langs, stuk) / SCHEMER_M) : 0;
}
