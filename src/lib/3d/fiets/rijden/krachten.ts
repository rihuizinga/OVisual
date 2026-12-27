import type { Stuur } from '../../wereld/bediening';
import { WIELBASIS_M, type Wegsoort } from '../typen';

const KMU = 1 / 3.6;
export const [RUSTIG_MS, SNEL_MS] = [16 * KMU, 24 * KMU];
/** Stevig doorlopen: de rest van de wereld ren je, dan is een wandeltempo erg traag. */
export const [LOOP_MS, STAPVOETS_MS] = [2.2, 2.8];
const PARKEERVAK_MS = 9 * KMU;
const ACHTERUIT_MS = 0.6;
const [OPTREKKEN, REMMEN] = [1.3, 3.2];
/** Rollen kost weinig, wind meer naarmate je harder gaat. */
const [ROLWEERSTAND, LUCHTWEERSTAND] = [0.22, 0.012];
const G = 9.81;
/** Zijwaartse versnelling die nog prettig voelt; ongeveer zestien graden overhellen. */
const BOCHT_MS2 = 2.8;
const STUUR_MAX = 0.8;

/** Hoe ver het stuur kan zonder om te vallen: stapvoets ver, op snelheid maar een beetje. */
export function grootsteUitslag(snelheid: number): number {
  return Math.min(STUUR_MAX, Math.atan((BOCHT_MS2 * WIELBASIS_M) / Math.max(0.01, snelheid * snelheid)));
}

export function overhellen(snelheid: number, uitslag: number): number {
  return Math.atan((snelheid * snelheid * Math.tan(uitslag)) / (WIELBASIS_M * G));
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
  if (stuur.vooruit < -0.15) return naar(snelheid, snelheid > 0.05 ? 0 : -ACHTERUIT_MS, REMMEN * -stuur.vooruit * sec);
  if (snelheid < 0) return naar(snelheid, 0, REMMEN * sec);
  const kracht = trapkracht(stuur, snelheid);
  const top = kracht * (soort === 'parkeervak' ? PARKEERVAK_MS : stuur.rennen ? SNEL_MS : RUSTIG_MS);
  const zwaarte = G * Math.sin(stijging);
  // Wie stilstaat, zet een voet aan de grond en rolt dus niet van een helling.
  if (kracht === 0 && snelheid < 0.3) return naar(snelheid, 0, sec);
  if (snelheid < top) {
    const over = 1 - (snelheid / top) ** 3;
    const duw = OPTREKKEN * (0.35 + 0.65 * over) - Math.max(-0.6, Math.min(0.9, zwaarte));
    return Math.min(top, snelheid + Math.max(snelheid < 1.2 ? 0.3 : -0.8, duw) * sec);
  }
  const uitrollen = ROLWEERSTAND + LUCHTWEERSTAND * snelheid * snelheid + zwaarte;
  return Math.max(0, Math.min(SNEL_MS * 1.35, snelheid - uitrollen * sec));
}

/** Snelheid met de fiets aan de hand. */
export function loopsnelheid(snelheid: number, { sec, stuur }: Pick<Rijsituatie, 'sec' | 'stuur'>): number {
  const kracht = stuur.vooruit < -0.15 ? stuur.vooruit : trapkracht(stuur, snelheid);
  const doel = kracht < 0 ? kracht * ACHTERUIT_MS : kracht * (stuur.rennen ? STAPVOETS_MS : LOOP_MS);
  return naar(snelheid, doel, REMMEN * sec);
}
