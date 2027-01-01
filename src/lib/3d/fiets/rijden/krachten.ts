import type { Stuur } from '../../wereld/bediening';
import { WIELBASIS_M, type Wegsoort } from '../typen';

const KMU = 1 / 3.6;
export const [RUSTIG_MS, SNEL_MS] = [16 * KMU, 24 * KMU];
/** Kies je op de snelheidsmeter voor harder, dan fiets je dertig, en ver door vegen vijftig. */
export const [HARD_MS, HARDST_MS] = [30 * KMU, 50 * KMU];
/** Stevig doorlopen: de rest van de wereld ren je, dan is een wandeltempo erg traag. */
export const [LOOP_MS, STAPVOETS_MS] = [2.2, 2.8];
const PARKEERVAK_MS = 9 * KMU;
const ACHTERUIT_MS = 0.6;
const [OPTREKKEN, HARD_OPTREKKEN, REMMEN, HARD_REMMEN] = [1.3, 3.4, 3.2, 6];
/** Rollen kost weinig, wind meer naarmate je harder gaat. */
const [ROLWEERSTAND, LUCHTWEERSTAND] = [0.22, 0.012];
const G = 9.81;
/** Zijwaartse versnelling die nog prettig voelt; ongeveer zestien graden overhellen, en op volle vaart zevenentwintig. */
const [BOCHT_MS2, HARDE_BOCHT_MS2] = [2.8, 5];
const STUUR_MAX = 0.8;
const KRAP_MS = 12 * KMU;
const KRAP_MS2 = 6.4;

/** Laat het midden van het stuur rustig. De buitenste helft stuurt geleidelijk krapper. */
export function scherpte(opzij: number): number {
  const t = Math.max(0, Math.min(1, (Math.abs(opzij) - 0.4) / 0.6));
  return t * t * (3 - 2 * t);
}

/** Rem geleidelijk af bij diep insturen. Een sterkere handrem of rem voor een voetganger gaat voor. */
export function bochtsnelheid(van: number, naar: number, scherp: number, sec: number): number {
  if (!scherp || naar <= KRAP_MS) return naar;
  const grens = KRAP_MS + (HARDST_MS - KRAP_MS) * (1 - scherp) ** 2;
  return Math.min(naar, Math.max(grens, van - REMMEN * scherp * sec));
}

/** Hoe ver het stuur kan zonder om te vallen: stapvoets ver, op snelheid maar een beetje. */
export function grootsteUitslag(snelheid: number, scherp = 0): number {
  const vlot = Math.max(0, Math.min(1, (snelheid - SNEL_MS) / (HARDST_MS - SNEL_MS)));
  const bocht = BOCHT_MS2 + (HARDE_BOCHT_MS2 - BOCHT_MS2) * vlot;
  const dwars = bocht + (KRAP_MS2 - bocht) * scherp;
  return Math.min(STUUR_MAX + 0.1 * scherp, Math.atan((dwars * WIELBASIS_M) / Math.max(0.01, snelheid * snelheid)));
}

export function overhellen(snelheid: number, uitslag: number): number {
  return Math.atan((snelheid * snelheid * Math.tan(uitslag)) / (WIELBASIS_M * G));
}

/** Boven de gewone snelheid knijp je harder. */
const remkracht = (snelheid: number) => (snelheid > SNEL_MS ? HARD_REMMEN : REMMEN);

/** Zoveel meter heb je nodig om stil te staan als je vol remt. */
export function remweg(snelheid: number): number {
  const gewoon = Math.min(snelheid, SNEL_MS) ** 2;
  return gewoon / (2 * REMMEN) + (snelheid ** 2 - gewoon) / (2 * HARD_REMMEN);
}

/** Hoe hard je hier kunt: in een parkeervak rustig, en anders zo hard als je kiest. */
function topsnelheid({ rennen, hard }: Stuur, soort: Wegsoort): number {
  if (soort === 'parkeervak') return PARKEERVAK_MS;
  if (hard) return rennen ? HARDST_MS : HARD_MS;
  return rennen ? SNEL_MS : RUSTIG_MS;
}

/** Hoe hard je trapt, van 0 tot 1. Alleen opzij duwen brengt je stapvoets de bocht door. */
export function trapkracht({ opzij, vooruit }: Stuur, snelheid: number): number {
  if (vooruit > 0.05) return Math.min(1, vooruit);
  return vooruit > -0.15 && Math.abs(opzij) > 0.3 && snelheid < 1.5 ? 0.35 : 0;
}

export interface Rijsituatie {
  sec: number;
  stuur: Stuur;
  /** Helling van de weg in de rijrichting, in radialen. */
  stijging: number;
  soort: Wegsoort;
}

const naar = (van: number, doel: number, stap: number) => (van < doel ? Math.min(doel, van + stap) : Math.max(doel, van - stap));

/** Nieuwe snelheid op de fiets: trappen, uitrollen, remmen en heuvels. */
export function fietssnelheid(snelheid: number, { sec, stuur, stijging, soort }: Rijsituatie): number {
  if (stuur.vooruit < -0.15) return naar(snelheid, snelheid > 0.05 ? 0 : -ACHTERUIT_MS, remkracht(snelheid) * -stuur.vooruit * sec);
  if (snelheid < 0) return naar(snelheid, 0, REMMEN * sec);
  const kracht = trapkracht(stuur, snelheid);
  const top = kracht * topsnelheid(stuur, soort);
  const zwaarte = G * Math.sin(stijging);
  // Wie stilstaat, zet een voet aan de grond en rolt dus niet van een helling.
  if (kracht === 0 && snelheid < 0.3) return naar(snelheid, 0, sec);
  if (snelheid < top) {
    const over = 1 - (snelheid / top) ** 3;
    const duw = (stuur.hard ? HARD_OPTREKKEN : OPTREKKEN) * (0.35 + 0.65 * over) - Math.max(-0.6, Math.min(0.9, zwaarte));
    return Math.min(top, snelheid + Math.max(snelheid < 1.2 ? 0.3 : -0.8, duw) * sec);
  }
  const uitrollen = ROLWEERSTAND + LUCHTWEERSTAND * snelheid * snelheid + zwaarte;
  return Math.max(0, Math.min(HARDST_MS, snelheid - uitrollen * sec));
}

/** Snelheid met de fiets aan de hand. */
export function loopsnelheid(snelheid: number, { sec, stuur }: Pick<Rijsituatie, 'sec' | 'stuur'>): number {
  const kracht = stuur.vooruit < -0.15 ? stuur.vooruit : trapkracht(stuur, snelheid);
  const doel = kracht < 0 ? kracht * ACHTERUIT_MS : kracht * (stuur.rennen ? STAPVOETS_MS : LOOP_MS);
  return naar(snelheid, doel, REMMEN * sec);
}
