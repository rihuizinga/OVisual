import { kortsteDraai } from '@/lib/rekenen/getal';
import type { Stuur } from './bediening';
import type { Spelerwereld } from './speler';
import type { Plaats, Stand } from './typen';
import { begrens } from './zoom';

/** Hoger vliegen voelt trager, dus daar ga je harder. */
const VLIEG_PER_M = 0.5;
const [TRAAGST, SNELST] = [7, 260];
const DRAAI_PER_S = 9;
/** Hoe snel je naar je landingsplek schuift: een deel van de afstand per seconde, en nooit harder dan dit. */
const [TREK_PER_S, TREK_MS] = [4, 30];
/** Zo laag vlieg je nog over de stoep. */
const LAAGST_M = 3;
/** Staat er een gebouw in de weg, dan ga je er in stapjes overheen, en niet sneller dan dit. */
const [STAPJE_M, STIJG_MS] = [2, 14];
/** Zo ver kijk je vooruit, in seconden vliegen. */
const VOORUIT_S = [0, 0.4, 0.8];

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

/** De laagste hoogte vanaf `y` waarop deze plekken vrij zijn. Hoger dan `zweefhoogte` staat hier niets. */
function bovenDaken(y: number, plekken: readonly Pick<Plaats, 'x' | 'z'>[], { dicht, zweefhoogte }: Spelerwereld): number {
  if (!dicht) return y;
  let vrij = y;
  while (vrij < zweefhoogte && plekken.some(({ x, z }) => dicht(x, vrij, z) || dicht(x, vrij + STAPJE_M, z))) vrij += STAPJE_M;
  return vrij;
}

/** Schuift naar de landingsplek toe zonder te schieten. */
function trekNaar({ x, z }: Pick<Plaats, 'x' | 'z'>, plek: Plaats, sec: number) {
  const ver = Math.hypot(plek.x - x, plek.z - z);
  const deel = ver > 0 ? Math.min(1 - Math.exp(-sec * TREK_PER_S), (TREK_MS * sec) / ver) : 0;
  return { x: x + (plek.x - x) * deel, z: z + (plek.z - z) * deel };
}

/** Hoe hoog je boven je landingsplek nog hangt: hoe dichterbij, hoe lager. */
const glijhoogte = ({ x, z }: Pick<Plaats, 'x' | 'z'>, y: number, plek: Plaats) =>
  begrens(Math.hypot(plek.x - x, plek.z - z) - 0.2, 0, Math.max(0, y - plek.y));

/** Eén stap vliegen. Laat je los, dan blijf je hangen waar je bent. Alleen wie helemaal inzoomt, daalt naar een veilige plek. */
export function vlieg(stand: Stand, { sec, stuur, kijkhoek, hoogte }: Vlucht, wereld: Spelerwereld) {
  const kracht = Math.min(1, Math.hypot(stuur.opzij, stuur.vooruit));
  const hoek = kijkhoek + Math.atan2(stuur.opzij, stuur.vooruit);
  const snelheid = kracht * begrens(stand.y * VLIEG_PER_M, TRAAGST, SNELST) * (stuur.rennen ? 2 : 1);
  const [vx, vz] = [Math.sin(hoek) * snelheid, -Math.cos(hoek) * snelheid];
  let [x, z] = [stand.x + vx * sec, stand.z + vz * sec];
  const plek = hoogte === 0 && kracht === 0 ? wereld.landing({ x, y: stand.y, z }) : null;
  if (plek) ({ x, z } = trekNaar({ x, z }, plek, sec));
  // Je gaat nooit omhoog omdat je stuurt of loslaat, alleen als er een gebouw voor je staat.
  const zweef = hoogte === 0 && kracht === 0 ? wereld.zweefhoogte : LAAGST_M;
  // Je glijdt schuin omlaag: ben je nog niet boven de plek, dan blijf je zo lang mogelijk boven de daken.
  const gewenst = plek ? plek.y + glijhoogte({ x, z }, stand.y, plek) : Math.max(hoogte, Math.min(stand.y, zweef));
  const doel = plek ? gewenst : bovenDaken(gewenst, VOORUIT_S.map((na) => ({ x: x + vx * na, z: z + vz * na })), wereld);
  const stap = (doel - stand.y) * (1 - Math.exp(-sec * 5));
  const y = stand.y + (doel > gewenst ? Math.min(stap, STIJG_MS * sec) : stap);
  // Je vliegt van de camera af; draait die, dan draai je in hetzelfde moment mee.
  const richting = kijkhoek;
  if (plek && Math.abs(y - plek.y) < 0.12 && Math.hypot(plek.x - x, plek.z - z) < 0.3) {
    return { stand: { ...plek, hoek: richting }, snelheid: 0, geland: true };
  }
  return { stand: { x, y, z, hoek: richting }, snelheid, geland: false };
}
