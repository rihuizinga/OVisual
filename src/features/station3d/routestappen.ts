import { looptekst, PIJL } from '@/lib/looptekst';
import type { Loopstap, Looproute } from '@/services/ov/types';

export type Verdieping = 'perron' | 'onder' | 'boven';

export interface Routestap {
  nummer: number;
  tekst: string;
  pijl: string | null;
  /** Hoogte aan het eind van de stap, gezien vanaf het beginperron. */
  verdieping: Verdieping;
  stap: Loopstap;
}

const PLAATS: Record<Verdieping, string> = { perron: '', onder: ', onder de sporen door', boven: ', boven de sporen langs' };

function verdiepingVan(niveau: number, begin: number): Verdieping {
  if (Math.abs(niveau - begin) < 0.5) return 'perron';
  return niveau < begin ? 'onder' : 'boven';
}

/** Genummerde aanwijzingen van perron tot perron. */
export function maakRoutestappen({ stappen }: Looproute, van: string, naar: string): Routestap[] {
  const begin = stappen[0]!.punten[0]!.niveau;
  const laatsteKlim = stappen.findLastIndex(({ soort }) => soort !== 'lopen');
  return stappen.map((stap, i) => {
    const verdieping = verdiepingVan(stap.punten.at(-1)!.niveau, begin);
    const isLopen = stap.soort === 'lopen';
    let tekst = looptekst(stap);
    if (isLopen) tekst += PLAATS[verdieping];
    if (isLopen && i === 0 && laatsteKlim !== -1) tekst += ` vanaf spoor ${van}`;
    else if (i === laatsteKlim || i === stappen.length - 1) tekst += ` naar spoor ${naar}`;
    return { nummer: i + 1, tekst, pijl: stap.richting && PIJL[stap.richting], verdieping, stap };
  });
}
