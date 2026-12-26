import { kortsteDraai } from '@/lib/rekenen/getal';
import type { Plaats, Stand } from '../typen';
import { begrens } from '../zoom';

/** Zittend zijn je ogen zo hoog boven de vloer. */
export const OOGHOOGTE_ZITTEND_M = 1.18;
/** Zover draai je van recht vooruit naar het raam: je ziet buiten, en ook nog waar je zit. */
const NAAR_RAAM = 0.62;

/** De knop om op te staan hangt net naast het midden van je blik, aan de kant van het gangpad; zo blijft het raam vrij. */
const [NAAST, VOOR_M, OMLAAG_M] = [0.2, 1, 0.05];

const naarRaam = ({ x, z, hoek }: Stand, gang: Plaats) => kortsteDraai(Math.atan2(x - gang.x, gang.z - z) - hoek);

/** Je draait nooit verder dan dit van recht vooruit; anders kijk je over je schouder. */
const HOOGSTENS = 1.2;

/** Waar je heen kijkt als je in de trein gaat zitten: naar het midden van je raam. Is dat niet bekend, dan schuin van het gangpad af. */
export function kijkNaarRaam(stoel: Stand, gang: Plaats, raam?: Plaats): number {
  if (raam) {
    const opzij = kortsteDraai(Math.atan2(raam.x - stoel.x, stoel.z - raam.z) - stoel.hoek);
    return stoel.hoek + begrens(opzij, -HOOGSTENS, HOOGSTENS);
  }
  return stoel.hoek + naarRaam(stoel, gang) * NAAR_RAAM;
}

/** Een plek die je altijd ziet als je zit, waar je ook heen kijkt. Je stoel zelf zie je niet door je eigen ogen. */
export function plekOmOpTeStaan(stoel: Stand, gang: Plaats, kijkhoek: number): Plaats {
  const hoek = kijkhoek - Math.sign(naarRaam(stoel, gang)) * NAAST;
  return { x: stoel.x + Math.sin(hoek) * VOOR_M, y: stoel.y + OOGHOOGTE_ZITTEND_M - OMLAAG_M, z: stoel.z - Math.cos(hoek) * VOOR_M };
}
