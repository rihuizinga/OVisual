import { looptekst, PIJL } from '@/lib/looptekst';
import type { Loopstap, Looproute } from '@/services/ov/types';

export type Verdieping = 'perron' | 'onder' | 'boven';

export interface Routestap {
  nummer: number;
  tekst: string;
  /** Korte tekst voor in het beeld, zonder cijfers: die zijn alleen voor sporen. */
  bord: string | null;
  pijl: string | null;
  /** Hoogte aan het eind van de stap, gezien vanaf het beginperron. */
  verdieping: Verdieping;
  stap: Loopstap;
}

const PLAATS: Record<Verdieping, string> = { perron: '', onder: ', onder de sporen door', boven: ', boven de sporen langs' };

const BORD: Record<Verdieping, string | null> = { perron: null, onder: 'Onder de sporen', boven: 'Boven de sporen' };

function verdiepingVan(niveau: number, begin: number): Verdieping {
  if (Math.abs(niveau - begin) < 0.5) return 'perron';
  return niveau < begin ? 'onder' : 'boven';
}

/** Aanwijzingen van perron tot perron. */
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
    const bord = isLopen ? BORD[verdieping] : [stap.richting && PIJL[stap.richting], looptekst(stap)].filter(Boolean).join(' ');
    return { nummer: i + 1, tekst, bord, pijl: stap.richting && PIJL[stap.richting], verdieping, stap };
  });
}
