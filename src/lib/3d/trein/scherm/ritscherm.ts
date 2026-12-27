import { klok, minutenTussen } from '@/lib/nederlandseTijd';
import type { Stopmoment } from '@/services/ov/types';
import { stationsnaam } from '../../geluid/omroep';

/** Een halte op het scherm. */
export interface Ritregel {
  naam: string;
  /** Aankomst volgens de dienstregeling: "13:26". */
  tijd: string;
  /** Zoveel minuten later dan gepland; 0 als hij op tijd is. */
  later: number;
  /** Null als het spoor niet bekend is. */
  spoor: string | null;
  ander: boolean;
}

/** Wat er op de schermen in de trein staat; komt altijd uit de gegevens van deze rit. */
export interface Ritscherm {
  naar: string;
  klok: string;
  /** De volgende halte; null als die niet bekend is, of als dit het eindpunt is. */
  volgende: Ritregel | null;
  daarna: Ritregel[];
  /** Plaatsen die de trein aandoet, zolang we de tijden niet weten. */
  via: string[];
  /** Staat er in plaats van een volgende halte. */
  melding: string | null;
}

export interface Ritstops {
  bestemming: string;
  /** De haltes waar de trein nog aankomt, de volgende eerst; null als we de rit niet kennen. */
  stops: readonly Stopmoment[] | null;
  /** Wat het vertrekbord noemt, voor als de haltes met tijden niet bekend zijn. */
  via?: readonly string[];
}

/** Meer regels past niet leesbaar op het scherm. */
const DAARNA = 3;

const regel = ({ halte, gepland, verwacht, spoor, spoorGewijzigd }: Stopmoment): Ritregel => ({
  naam: stationsnaam(halte), tijd: klok(gepland), later: Math.max(0, minutenTussen(gepland, verwacht) || 0), spoor, ander: spoorGewijzigd,
});

/** De haltes na de volgende; zijn het er veel, dan de eerstvolgende en altijd het eindpunt. */
const kies = <T>(rest: readonly T[]): T[] => (rest.length <= DAARNA ? [...rest] : [...rest.slice(0, DAARNA - 1), rest.at(-1)!]);

export function maakRitscherm({ bestemming, stops, via = [] }: Ritstops, nu: number): Ritscherm {
  const [eerste, ...rest] = stops ?? [];
  return {
    naar: stationsnaam(bestemming), klok: klok(new Date(nu).toISOString()),
    volgende: eerste ? regel(eerste) : null, daarna: kies(rest).map(regel),
    via: stops ? [] : via.map(stationsnaam), melding: stops && !eerste ? 'Eindpunt van deze trein' : null,
  };
}

const minuten = (aantal: number) => (aantal === 1 ? '1 minuut' : `${aantal} minuten`);

function zin({ naam, tijd, later, spoor, ander }: Ritregel): string {
  const vertraagd = later > 0 ? `, ${minuten(later)} later` : '';
  const perron = spoor ? `, ${ander ? 'gewijzigd ' : ''}spoor ${spoor}` : '';
  return `${naam} om ${tijd}${vertraagd}${perron}`;
}

/** Hetzelfde als op het scherm, om voor te lezen. */
export function schermInWoorden({ naar, klok: nu, volgende, daarna, via, melding }: Ritscherm): string {
  return [
    `Trein naar ${naar}. Het is ${nu}.`,
    volgende && `Volgende halte: ${zin(volgende)}.`,
    daarna.length > 0 && `Daarna: ${daarna.map(zin).join('; ')}.`,
    via.length > 0 && `Via ${via.join(', ')}.`,
    melding && `${melding}.`,
  ].filter(Boolean).join(' ');
}
