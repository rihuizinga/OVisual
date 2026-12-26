import { kortsteDraai } from '@/lib/rekenen/getal';
import type { Plaats, Stand } from '../typen';

/** Zittend zijn je ogen zo hoog boven de vloer. */
export const ZITHOOGTE_M = 1.18;
/** Zover draai je van recht vooruit naar het raam: je ziet buiten, en ook nog waar je zit. */
const NAAR_RAAM = 0.62;

/** De knop om op te staan hangt net naast het midden van je blik, aan de kant van het gangpad; zo blijft het raam vrij. */
const [NAAST, VOOR_M, OMLAAG_M] = [0.2, 1, 0.05];

const naarRaam = ({ x, z, hoek }: Stand, gang: Plaats) => kortsteDraai(Math.atan2(x - gang.x, gang.z - z) - hoek);

/** Waar je heen kijkt als je in de trein gaat zitten. Het raam is aan de andere kant dan het gangpad. */
export function kijkNaarRaam(stoel: Stand, gang: Plaats): number {
  return stoel.hoek + naarRaam(stoel, gang) * NAAR_RAAM;
}

/** Een plek die je altijd ziet als je zit, waar je ook heen kijkt. Je stoel zelf zie je niet door je eigen ogen. */
export function plekOmOpTeStaan(stoel: Stand, gang: Plaats, kijkhoek: number): Plaats {
  const hoek = kijkhoek - Math.sign(naarRaam(stoel, gang)) * NAAST;
  return { x: stoel.x + Math.sin(hoek) * VOOR_M, y: stoel.y + ZITHOOGTE_M - OMLAAG_M, z: stoel.z - Math.cos(hoek) * VOOR_M };
}
