import { serverAdres } from '@/services/ov/api/adres';
import { isGewoon, kuis, kuisSpoor, noemToestel } from './kuis';

/**
 * `fout`: er ging iets mis in de code. `beeld weg`: het toestel pakte het 3D-beeld af. `afgesloten`: de telefoon sloot de pagina af
 * terwijl je rondliep; dat merken we pas de volgende keer.
 */
export type Storingsoort = 'fout' | 'beeld weg' | 'afgesloten';

export interface Storing {
  soort: Storingsoort;
  fout?: unknown;
  /** Hoeveel seconden de wereld toen open was. */
  na?: number;
}

const UIT = 'ovisual.meldingen.uit';
/** Eén kapot ding kan elk beeld een fout geven. */
const HOOGSTENS = 5;

let gemeld: string[] = [];

export function magMelden(): boolean {
  try {
    return localStorage.getItem(UIT) === null;
  } catch {
    return true;
  }
}

export function zetMelden(aan: boolean) {
  try {
    if (aan) localStorage.removeItem(UIT);
    else localStorage.setItem(UIT, '1');
  } catch {
    // Zonder opslag geldt de keuze niet voor later.
  }
}

/** Stuurt een korte melding naar onze eigen server, zonder naam, plek of reis. Gaat dat niet, dan merkt niemand er iets van. */
export function meldStoring({ soort, fout, na }: Storing) {
  if (!import.meta.env.PROD || !magMelden() || (fout !== undefined && isGewoon(fout))) return;
  const { name = '', message = '', stack } = (fout ?? {}) as Partial<Error>;
  const tekst = kuis(fout instanceof Error ? `${name}: ${message}` : String(fout ?? ''));
  if (gemeld.length >= HOOGSTENS || gemeld.includes(soort + tekst)) return;
  gemeld.push(soort + tekst);
  const melding = {
    soort, tekst, sporen: kuisSpoor(stack), toestel: noemToestel(navigator.userAgent),
    versie: (import.meta.env.VITE_VERSIE ?? '').slice(0, 8), ...(na !== undefined && { na: Math.round(na) }),
  };
  try {
    navigator.sendBeacon(serverAdres('storing'), JSON.stringify(melding));
  } catch {
    // Een oude browser kan dit niet.
  }
}

/** Voor een fout die niemand opving. */
export function letOpStoringen() {
  addEventListener('error', ({ error }) => error && meldStoring({ soort: 'fout', fout: error }));
  addEventListener('unhandledrejection', ({ reason }) => meldStoring({ soort: 'fout', fout: reason }));
}

/** Alleen voor de proeven. */
export const vergeetStoringen = () => void (gemeld = []);
