import { kortsteDraai } from '@/lib/rekenen/getal';
import type { Plaats, Stand } from '../typen';
import { begrens } from '../zoom';

/** Zittend zijn je ogen zo hoog boven de vloer. */
export const OOGHOOGTE_ZITTEND_M = 1.18;
/**
 * Zover draai je van recht vooruit naar het raam. Op een staande telefoon vult het raam dan de breedte, loopt het kozijn bijna
 * recht en ligt de rand van je tafel onderin. Kijk je schuiner, dan vult wie tegenover je zit het beeld.
 */
const [MINST, HOOGSTENS, ZONDER_RAAM] = [1.15, 1.25, 0.35];
/** Je kijkt een tikje omlaag. */
export const HELLING_ZITTEND = 0.08;
/** Je hoofd leunt iets naar het gangpad en naar achteren. Heb je een raam, dan buig je iets voorover: langs de stoel naast je. */
const [NAAR_ACHTEREN_M, NAAR_GANGPAD_M, VOOROVER_M] = [0.25, 0.25, 0.05];

/** De knop om op te staan hangt net naast het midden van je blik, onder het raam: zo blijft het uitzicht vrij. */
const [NAAST, VOOR_M, OMLAAG_M] = [0.2, 1, 0.42];

const naarRaam = ({ x, z, hoek }: Stand, gang: Plaats) => kortsteDraai(Math.atan2(x - gang.x, gang.z - z) - hoek);

/** Een klapstoel staat dwars: het raam zit achter je, en voor je zie je de wagon. */
const staatDwars = (stoel: Stand, gang: Plaats) => Math.abs(Math.cos(naarRaam(stoel, gang))) > 0.7;

/** Waar je heen kijkt als je in de trein gaat zitten: schuin naar je raam, met de wagon er nog bij. */
export function kijkNaarRaam(stoel: Stand, gang: Plaats, raam?: Plaats): number {
  if (staatDwars(stoel, gang)) return stoel.hoek;
  const kant = Math.sign(naarRaam(stoel, gang));
  if (!raam) return stoel.hoek + kant * ZONDER_RAAM;
  const opzij = kortsteDraai(Math.atan2(raam.x - stoel.x, stoel.z - raam.z) - stoel.hoek);
  return stoel.hoek + kant * begrens(Math.abs(opzij), MINST, HOOGSTENS);
}

/** Waar je hoofd is als je zit, gezien vanaf het midden van je stoel. */
export function leunOver(stoel: Stand, gang: Plaats, raam?: Plaats): { x: number; z: number } {
  if (staatDwars(stoel, gang)) return { x: 0, z: 0 };
  const [sin, cos, opzij] = [Math.sin(stoel.hoek), Math.cos(stoel.hoek), -Math.sign(naarRaam(stoel, gang)) * NAAR_GANGPAD_M];
  const vooruit = raam ? VOOROVER_M : -NAAR_ACHTEREN_M;
  return { x: sin * vooruit + cos * opzij, z: -cos * vooruit + sin * opzij };
}

/** Een plek die je vanaf je ogen altijd ziet als je zit, waar je ook heen kijkt. Je stoel zelf zie je niet door je eigen ogen. */
export function plekOmOpTeStaan(stoel: Stand & { raam?: Plaats }, gang: Plaats, kijkhoek: number): Plaats {
  const oog = leunOver(stoel, gang, stoel.raam);
  const hoek = kijkhoek - Math.sign(naarRaam(stoel, gang)) * NAAST;
  return {
    x: stoel.x + oog.x + Math.sin(hoek) * VOOR_M,
    y: stoel.y + OOGHOOGTE_ZITTEND_M - OMLAAG_M,
    z: stoel.z + oog.z - Math.cos(hoek) * VOOR_M,
  };
}
