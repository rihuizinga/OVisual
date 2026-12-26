import { kortsteDraai } from '@/lib/rekenen/getal';
import type { Stuur } from './bediening';
import type { Spelerwereld } from './speler';
import type { Stand } from './typen';
import { begrens } from './zoom';

/** Hoger vliegen voelt trager, dus daar ga je harder. */
const VLIEG_PER_M = 0.5;
const [TRAAGST, SNELST] = [7, 260];
const DRAAI_PER_S = 9;
/** Vanaf deze hoogte trekt de landingsplek je zachtjes naar zich toe. */
const LANDEN_M = 70;

/** Draait vloeiend mee, langs de kortste kant. */
export function draaiNaar(van: number, naar: number, sec: number): number {
  return van + kortsteDraai(naar - van) * (1 - Math.exp(-sec * DRAAI_PER_S));
}

interface Vlucht {
  sec: number;
  stuur: Stuur;
  kijkhoek: number;
  /** Gewenste hoogte boven de grond; 0 is landen. */
  hoogte: number;
}

/** Eén stap vliegen. Wie laag hangt en niet stuurt, daalt vanzelf naar een veilige plek. */
export function vlieg(stand: Stand, { sec, stuur, kijkhoek, hoogte }: Vlucht, { landing, zweefhoogte }: Spelerwereld) {
  const kracht = Math.min(1, Math.hypot(stuur.opzij, stuur.vooruit));
  const hoek = kijkhoek + Math.atan2(stuur.opzij, stuur.vooruit);
  const snelheid = kracht * begrens(stand.y * VLIEG_PER_M, TRAAGST, SNELST) * (stuur.rennen ? 2 : 1);
  let x = stand.x + Math.sin(hoek) * snelheid * sec;
  let z = stand.z - Math.cos(hoek) * snelheid * sec;
  const plek = hoogte < LANDEN_M && kracht === 0 ? landing({ x, y: stand.y, z }) : null;
  if (plek) {
    const trek = 1 - Math.exp(-sec * (1.2 + (LANDEN_M - hoogte) / 14));
    x += (plek.x - x) * trek;
    z += (plek.z - z) * trek;
  }
  const doel = plek ? plek.y + hoogte : Math.max(hoogte, zweefhoogte);
  const y = stand.y + (doel - stand.y) * (1 - Math.exp(-sec * 5));
  // Je vliegt van de camera af; draait die, dan draai je in hetzelfde moment mee.
  const richting = kijkhoek;
  if (plek && hoogte === 0 && Math.abs(y - plek.y) < 0.12 && Math.hypot(plek.x - x, plek.z - z) < 0.3) {
    return { stand: { ...plek, hoek: richting }, snelheid: 0, geland: true };
  }
  return { stand: { x, y, z, hoek: richting }, snelheid, geland: false };
}
