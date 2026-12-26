import type { Buitenspullen } from '../../lib/3d/omgeving/spullen/typen';
import { pakUit, type IngepakteGrond } from '../../lib/wegen/inpakken';
import type { Grond } from '../../lib/wegen/grond';

/** Bestand in `kaarten/`, gemaakt met `scripts/omgeving/vasteKaart.ts`. */
export interface Kaartbestand {
  /** Bronvermelding is verplicht en reist mee met de gegevens. */
  bron: string;
  /** Dag waarop de kaart is opgehaald. */
  opgehaald: string;
  grond: IngepakteGrond;
  spullen: Buitenspullen;
}

export interface VasteKaart {
  grond: Grond;
  spullen: Buitenspullen;
}

const ADRESSEN = import.meta.glob<string>('./kaarten/*.json', { query: '?url', import: 'default', eager: true });

async function haal(adres: string): Promise<VasteKaart | null> {
  try {
    const antwoord = await fetch(adres);
    if (!antwoord.ok) return null;
    const { grond, spullen } = (await antwoord.json()) as Kaartbestand;
    return { grond: pakUit(grond), spullen };
  } catch {
    return null;
  }
}

const gevraagd = new Map<string, Promise<VasteKaart | null>>();

/**
 * De straat van een station die met de website meekomt, zodat hij er meteen ligt, ook als de server nog moet opstarten.
 * `null` als dit station geen eigen bestand heeft of het niet lukt; vraag het dan aan de server.
 */
export async function vasteKaart(station: string): Promise<VasteKaart | null> {
  const adres = ADRESSEN[`./kaarten/${station.toUpperCase()}.json`];
  if (!adres) return null;
  const vraag = gevraagd.get(station) ?? haal(adres);
  gevraagd.set(station, vraag);
  const kaart = await vraag;
  // Mislukt? Dan mag een volgende vraag het opnieuw proberen.
  if (!kaart) gevraagd.delete(station);
  return kaart;
}
