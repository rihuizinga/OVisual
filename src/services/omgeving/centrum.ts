import type { Buitenspullen } from '../../lib/3d/omgeving/spullen/typen';
import type { Plattegrond } from '../ov/types';

/** Wat er staat voorbij de kaart van het station. Gemaakt met `scripts/omgeving/verreSpullen.ts` en `verrePaden.py`. */
export interface Centrumbestand {
  /** Bronvermelding is verplicht en reist mee met de gegevens. */
  bron: string;
  opgehaald: string;
  spullen: Buitenspullen;
  /** Looppaden op straat, voor de oversteekplaatsen. */
  paden: NonNullable<Plattegrond['paden']>;
}

const ADRESSEN = import.meta.glob<string>('./centrum/*.json', { query: '?url', import: 'default', eager: true });
const gevraagd = new Map<string, Promise<Centrumbestand | null>>();

async function haal(adres: string): Promise<Centrumbestand | null> {
  try {
    const antwoord = await fetch(adres);
    return antwoord.ok ? ((await antwoord.json()) as Centrumbestand) : null;
  } catch {
    return null;
  }
}

/** Bomen, bankjes en looppaden van het centrum bij een station; `null` als dat er niet is of niet lukt. */
export async function centrumBij(station: string): Promise<Centrumbestand | null> {
  const code = station.toUpperCase();
  const adres = ADRESSEN[`./centrum/${code}.json`];
  if (!adres) return null;
  const vraag = gevraagd.get(code) ?? haal(adres);
  gevraagd.set(code, vraag);
  const centrum = await vraag;
  // Mislukt? Dan mag een volgende vraag het opnieuw proberen.
  if (!centrum) gevraagd.delete(code);
  return centrum;
}

/** Twee lijsten met dingen op straat als één lijst. */
export function samen(a: Buitenspullen, b: Buitenspullen): Buitenspullen {
  const uit: Buitenspullen = { ...a };
  for (const [soort, plekken] of Object.entries(b) as [keyof Buitenspullen, [number, number][]][]) {
    uit[soort] = [...(uit[soort] ?? []), ...plekken];
  }
  return uit;
}
