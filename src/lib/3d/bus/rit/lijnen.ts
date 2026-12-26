import type { Haltevertrek } from '@/services/ov/types';
import type { Voertuigsoort } from '../soort/typen';
import type { Windkant } from '../weg/delft';

export interface Lijnweg {
  soort: Voertuigsoort['naam'];
  /** Naar welke kant de bus het plein af gaat. */
  kant: Windkant;
  /** De eerste halte na het station. */
  volgende: string;
  /** Ligt die halte in onze wereld? Dan kun je meerijden. */
  mee: boolean;
}

const ZUIDPOORT: Lijnweg = { soort: 'bus', kant: 'zuid', volgende: 'Zuidpoort', mee: false };
const KRAKEELPOLDER: Lijnweg = { soort: 'bus', kant: 'zuid', volgende: 'Krakeelpolderweg', mee: false };

/** Naar de landelijke dienstregeling van december 2026. */
const LIJNEN: Readonly<Record<string, Lijnweg>> = {
  33: KRAKEELPOLDER, 37: KRAKEELPOLDER, 64: KRAKEELPOLDER,
  53: { soort: 'bus', kant: 'noord', volgende: 'Prinsenhof', mee: false },
  60: ZUIDPOORT, 62: ZUIDPOORT, 63: ZUIDPOORT, 69: ZUIDPOORT,
  61: { soort: 'bus', kant: 'noord', volgende: 'Bolwerk', mee: true },
};

/** Lijn 19, per perron. Op lijn 1 rijdt nog een ouder soort tram, die we niet hebben nagemaakt. */
const TRAMMEN: Readonly<Record<string, Lijnweg>> = {
  A: { soort: 'tram', kant: 'zuid', volgende: 'Zuidpoort', mee: false },
  B: { soort: 'tram', kant: 'noord', volgende: 'Prinsenhof', mee: true },
  C: { soort: 'tram', kant: 'noord', volgende: 'Prinsenhof', mee: true },
};

/** Waar deze bus heen rijdt; null als we het niet weten. Lijn 455 gaat van perron F de ene kant op en van perron G de andere. */
export function lijnweg({ lijn, perron, soort }: Pick<Haltevertrek, 'lijn' | 'perron' | 'soort'>): Lijnweg | null {
  if (soort === 'tram') return lijn === '19' ? (TRAMMEN[perron ?? ''] ?? null) : null;
  if (lijn === '455') return perron === 'F' ? ZUIDPOORT : KRAKEELPOLDER;
  return LIJNEN[lijn] ?? null;
}
