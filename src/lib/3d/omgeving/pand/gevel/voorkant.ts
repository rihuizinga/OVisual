import type { Bouwer, Verf } from '../bouwer';
import { aantalRamen } from '../muur/dichteVakken';
import type { Hoek } from '../muur/knip';
import type { Pandgegevens, Pandkenmerk, Pandstijl } from '../typen';
import type { Muurvlak, Pandvorm } from '../vlakken';
import { INTERBELLUM_TOT, zetInterbellum } from './interbellum';
import { zetKroonlijst } from './kroonlijst';
import { meetProfiel } from './profiel';
import { zetStoep } from './stoep';
import { deurvak, OUD_TOT } from './tijdvak';
import { zetTopgevel } from './topgevel';
import { maakWand } from './wand';

/** Zo scheef mag een muur staan ten opzichte van wat de kaart de voorkant noemt (ongeveer 18 graden). */
const RECHT = 0.95;
/** Een muur die zoveel verder naar achteren ligt, is de achtergevel. */
const DIEP_M = 2;
/** Breder dan dit is geen huis met een topgevel meer. */
const TOP_TOT_M = 11;
const MEESTE_RAMEN = 7;
/** Een vak smaller dan dit kan niet; dan gaat de beschrijving over een andere gevel. */
const SMALSTE_VAK_M = 1;

export interface Voorgevel {
  /** -1 als de bron deze muur binnenstebuiten legde. */
  kant: 1 | -1;
  /** Zoveel vakken met een raam of deur naast elkaar. */
  ramen: number;
  /** De eerste gevel heeft de voordeur of de winkelpui. */
  eerste: boolean;
}

/** Zoekt de muur aan straat: van de voorste muren die op de grond beginnen de breedste. */
export function zoekVoorgevel(muren: readonly Muurvlak[], voor: number): { nummer: number; kant: 1 | -1 } | null {
  const hoek = (voor * Math.PI) / 180;
  const kandidaten = muren.flatMap((m, nummer) => {
    const mee = m.nx * Math.sin(hoek) + m.nz * Math.cos(hoek);
    if (Math.abs(mee) < RECHT || m.onder > 1 || m.tot - m.van < 2) return [];
    const kant: 1 | -1 = mee > 0 ? 1 : -1;
    return [{ nummer, kant, diep: m.afstand * kant, breed: m.tot - m.van }];
  });
  const voorste = Math.max(...kandidaten.map(({ diep }) => diep));
  const [beste] = kandidaten.filter(({ diep }) => voorste - diep < DIEP_M).sort((a, b) => b.breed - a.breed);
  return beste ? { nummer: beste.nummer, kant: beste.kant } : null;
}

const GESPIEGELD = { links: 'rechts', rechts: 'links', midden: 'midden', geen: 'geen' } as const;

/** De gevels aan straat per muurnummer, en de stijl met de deur op de goede plek. Zonder bekende voorkant blijft alles zoals het was. */
export function vindVoorkanten({ muren }: Pandvorm, stijl: Pandstijl, kenmerk: Pandkenmerk | undefined) {
  const kanten = new Map<number, Voorgevel>();
  let deur = stijl.deur;
  (kenmerk?.voor ?? []).forEach((richting, i) => {
    const gevel = zoekVoorgevel(muren, richting);
    if (!gevel || kanten.has(gevel.nummer)) return;
    const eerste = i === 0;
    const m = muren[gevel.nummer]!;
    const breed = m.tot - m.van;
    const bekend = eerste && kenmerk?.ramen && breed / kenmerk.ramen > SMALSTE_VAK_M ? kenmerk.ramen : 0;
    const ramen = Math.min(MEESTE_RAMEN, bekend || aantalRamen(breed, stijl.raam));
    kanten.set(gevel.nummer, { kant: gevel.kant, ramen, eerste });
    if (!eerste) return;
    if (!kenmerk?.deur && ramen >= 5) deur = 'midden';
    if (gevel.kant < 0) deur = GESPIEGELD[deur];
  });
  return { kanten, stijl: { ...stijl, deur } };
}

interface Opzet {
  bouwer: Bouwer;
  vorm: Pandvorm;
  /** Welke muur van het gebouw. */
  nummer: number;
  gegevens: Pandgegevens;
  stijl: Pandstijl;
  voor: Voorgevel;
  verf: Verf;
  /** De driehoeken van de bron, in meters op de muur. */
  driehoeken: readonly (readonly Hoek[])[];
}

/**
 * Zet een oude voorgevel neer: één gave muur met ramen, en wat er echt uitsteekt, zoals een topgevel of kroonlijst en de stoep.
 * Geeft terug tot welke hoogte de muren van de bron nu overbodig zijn; 0 als deze gevel daar niet geschikt voor is.
 */
export function zetVoorkant({ bouwer, vorm, nummer, gegevens, stijl, voor, verf, driehoeken }: Opzet): number {
  const m = vorm.muren[nummer]!;
  if (gegevens.bouwjaar >= INTERBELLUM_TOT || m.boven > 24) return 0;
  const profiel = meetProfiel(m.tot - m.van, driehoeken);
  if (!profiel) return 0;
  const { goot, top, punt } = profiel;
  const wand = maakWand(bouwer, m, vorm, voor.kant);
  if (gegevens.bouwjaar >= OUD_TOT) {
    if (!punt) zetInterbellum({ wand, gebouw: verf.gebouw, goot, stijl, ...voor });
    return 0;
  }
  wand.muur(goot, verf);
  if (voor.eerste && stijl.plint === 'voordeur' && stijl.deur !== 'geen') {
    zetStoep(wand, verf.gebouw, deurvak(stijl.deur, voor.ramen), voor.ramen);
  }
  const { top: soort } = stijl;
  if (punt && soort !== 'lijst' && wand.breed < TOP_TOT_M) {
    zetTopgevel({ wand, soort, goot, nok: top, verf, stijl });
    return Infinity;
  }
  zetKroonlijst(wand, verf.gebouw, goot, stijl.zaad);
  return punt ? goot : Infinity;
}
