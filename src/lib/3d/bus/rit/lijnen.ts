import type { Haltevertrek } from '@/services/ov/types';
import type { Windkant } from '../weg/delft';

export interface Lijnweg {
  /** Naar welke kant de bus het plein af gaat. */
  kant: Windkant;
  /** De eerste halte na het station. */
  volgende: string;
  /** Ligt die halte in onze wereld? Dan kun je meerijden. */
  bolwerk: boolean;
}

const ZUIDPOORT: Lijnweg = { kant: 'zuid', volgende: 'Zuidpoort', bolwerk: false };
const KRAKEELPOLDER: Lijnweg = { kant: 'zuid', volgende: 'Krakeelpolderweg', bolwerk: false };

/** Naar de landelijke dienstregeling van december 2026. */
const LIJNEN: Readonly<Record<string, Lijnweg>> = {
  33: KRAKEELPOLDER, 37: KRAKEELPOLDER, 64: KRAKEELPOLDER,
  53: { kant: 'noord', volgende: 'Prinsenhof', bolwerk: false },
  60: ZUIDPOORT, 62: ZUIDPOORT, 63: ZUIDPOORT, 69: ZUIDPOORT,
  61: { kant: 'noord', volgende: 'Bolwerk', bolwerk: true },
};

/** Waar deze bus heen rijdt; null als we het niet weten. Lijn 455 gaat van perron F de ene kant op en van perron G de andere. */
export function lijnweg({ lijn, perron }: Pick<Haltevertrek, 'lijn' | 'perron'>): Lijnweg | null {
  if (lijn === '455') return perron === 'F' ? ZUIDPOORT : KRAKEELPOLDER;
  return LIJNEN[lijn] ?? null;
}
