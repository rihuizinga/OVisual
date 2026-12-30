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

/** Hoger dan dit staat er in Delft niets. */
const HOOGSTE_TOREN_M = 115;
/** Zo ver blijf je van een gevel, en zo lang ben je. */
const [RUIM_M, LENGTE_M] = [0.8, 1.6];
const ROND = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** Een muur is dun; met grotere stapjes schiet je erdoorheen. */
const VOET_M = 0.4;
/** Kun je niet rechtdoor, dan glijd je langs de gevel: eerst een beetje opzij, dan steeds meer. */
const OPZIJ_RAD = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2];

/** Schuift in kleine stapjes op, langs gebouwen in plaats van erdoorheen. Zit je er al in, dan mag je eruit. */
function langsGevels(van: Plaats, dx: number, dz: number, { dicht }: Spelerwereld, ruim = RUIM_M): Pick<Plaats, 'x' | 'z'> {
  if (!dicht) return { x: van.x + dx, z: van.z + dz };
  const vast = (x: number, z: number) => ROND.some(([a, b]) =>
    [0, LENGTE_M].some((hoog) => dicht(x + a * ruim, van.y + hoog, z + b * ruim)));
  const stappen = Math.ceil(Math.hypot(dx, dz) / VOET_M);
  let { x, z } = van;
  for (let i = 0; i < stappen; i++) {
    const zatVast = vast(x, z);
    const draai = OPZIJ_RAD.map((hoek) => {
      const [s, c] = [Math.sin(hoek), Math.cos(hoek)];
      return { x: x + ((dx * c - dz * s) * c) / stappen, z: z + ((dx * s + dz * c) * c) / stappen };
    }).find((plek) => zatVast || !vast(plek.x, plek.z));
    if (!draai) break;
    ({ x, z } = draai);
  }
  return { x, z };
}

/** De laagste hoogte vanaf `y` waarop deze plekken vrij zijn. */
function bovenDaken(y: number, plekken: readonly Pick<Plaats, 'x' | 'z'>[], { dicht }: Spelerwereld): number {
  if (!dicht) return y;
  let vrij = y;
  while (vrij < HOOGSTE_TOREN_M && plekken.some(({ x, z }) => dicht(x, vrij, z) || dicht(x, vrij + STAPJE_M, z))) vrij += STAPJE_M;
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
  let { x, z } = langsGevels(stand, vx * sec, vz * sec, wereld);
  const plek = hoogte === 0 && kracht === 0 ? wereld.landing({ x, y: stand.y, z }) : null;
  // Ligt de plek zelf onder een dak, zoals een perron, dan moet je daar wel doorheen.
  const eromheen = plek && !wereld.dicht?.(plek.x, plek.y + LENGTE_M, plek.z);
  if (plek) {
    const heen = trekNaar({ x, z }, plek, sec);
    const vrij = eromheen ? langsGevels({ x, y: stand.y, z }, heen.x - x, heen.z - z, wereld, 0) : heen;
    const over = Math.hypot(heen.x - vrij.x, heen.z - vrij.z) > 0.01;
    ({ x, z } = vrij);
    // Staat er een huis tussen jou en je plek, dan ga je er eerst overheen.
    if (over) return { stand: { x, y: stand.y + STIJG_MS * sec, z, hoek: kijkhoek }, snelheid, geland: false };
  }
  // Je gaat nooit omhoog omdat je stuurt of loslaat, alleen als er een gebouw voor je staat.
  const zweef = hoogte === 0 && kracht === 0 ? wereld.zweefhoogte : LAAGST_M;
  // Je glijdt schuin omlaag: ben je nog niet boven de plek, dan blijf je zo lang mogelijk boven de daken.
  const gewenst = plek ? plek.y + glijhoogte({ x, z }, stand.y, plek) : Math.max(hoogte, Math.min(stand.y, zweef));
  const doel = plek && !eromheen ? gewenst : bovenDaken(gewenst, VOORUIT_S.map((na) => ({ x: x + vx * na, z: z + vz * na })), wereld);
  const stap = (doel - stand.y) * (1 - Math.exp(-sec * 5));
  const y = stand.y + (doel > gewenst ? Math.min(stap, STIJG_MS * sec) : stap);
  // Je vliegt van de camera af; draait die, dan draai je in hetzelfde moment mee.
  const richting = kijkhoek;
  if (plek && Math.abs(y - plek.y) < 0.12 && Math.hypot(plek.x - x, plek.z - z) < 0.3) {
    return { stand: { ...plek, hoek: richting }, snelheid: 0, geland: true };
  }
  return { stand: { x, y, z, hoek: richting }, snelheid, geland: false };
}
