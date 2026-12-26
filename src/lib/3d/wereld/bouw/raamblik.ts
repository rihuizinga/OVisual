import { kortsteDraai } from '@/lib/rekenen/getal';
import type { Plaats, Stand } from '../typen';

/** Zittend zijn je ogen zo hoog boven de vloer. */
export const ZITHOOGTE_M = 1.18;
/** Zover draai je van recht vooruit naar het raam: je ziet buiten, en ook nog waar je zit. */
const NAAR_RAAM = 0.62;

/** Waar je heen kijkt als je in de trein gaat zitten. Het raam is aan de andere kant dan het gangpad. */
export function kijkNaarRaam({ x, z, hoek }: Stand, gang: Plaats): number {
  const raam = Math.atan2(x - gang.x, gang.z - z);
  return hoek + kortsteDraai(raam - hoek) * NAAR_RAAM;
}
