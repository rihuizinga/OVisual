import type { Buitenspullen } from '../../lib/3d/omgeving/spullen/typen';
import { pakUit, type IngepakteGrond } from '../../lib/wegen/inpakken';
import type { Grond } from '../../lib/wegen/grond';
import type { Plattegrond, Voorziening } from '../ov/types';

/** Bestand in `kaarten/`, gemaakt met `scripts/omgeving/vasteKaart.ts`. */
export interface Kaartbestand {
  /** Bronvermelding is verplicht en reist mee met de gegevens. */
  bron: string;
  /** Dag waarop de kaart is opgehaald. */
  opgehaald: string;
  grond: IngepakteGrond;
  spullen: Buitenspullen;
  /** Sporen, perrons en trappen: zonder dit gaat de wereld niet open. */
  plattegrond: Plattegrond;
  /** Welke zaken er zitten. Zonder openingstijden, want die veranderen; die weet alleen de server. */
  voorzieningen: Voorziening[];
}

export type VasteKaart = Omit<Kaartbestand, 'bron' | 'opgehaald' | 'grond'> & { grond: Grond };

const ADRESSEN = import.meta.glob<string>('./kaarten/*.json', { query: '?url', import: 'default', eager: true });

async function haal(adres: string): Promise<VasteKaart | null> {
  try {
    const antwoord = await fetch(adres);
    if (!antwoord.ok) return null;
    const { grond, spullen, plattegrond, voorzieningen } = (await antwoord.json()) as Kaartbestand;
    return { grond: pakUit(grond), spullen, plattegrond, voorzieningen };
  } catch {
    return null;
  }
}

const gevraagd = new Map<string, Promise<VasteKaart | null>>();

/**
 * Het stuk stad dat verder weg ligt, zoals de Markt in Delft. Het station gaat open zonder; dit hoort erbij zodra het er is.
 * `null` als er geen bestand is of het niet lukt.
 */
export async function verreGrond(station: string): Promise<Grond | null> {
  const adres = ADRESSEN[`./kaarten/${station.toUpperCase()}-centrum.json`];
  if (!adres) return null;
  try {
    const antwoord = await fetch(adres);
    return antwoord.ok ? pakUit(((await antwoord.json()) as Pick<Kaartbestand, 'grond'>).grond) : null;
  } catch {
    return null;
  }
}

/** Een stuk stad dat je alleen soms nodig hebt. */
export type Stadsstuk = Pick<VasteKaart, 'grond' | 'spullen'>;

/**
 * De straten voorbij het centrum, zie `stadsdelen.ts`. Vraag dit pas als iemand in de buurt komt, en laat het los als
 * die weer weg is: we bewaren het hier niet. `null` als het er niet is of niet lukt.
 */
export async function haalAanbouw(station: string, naam: string): Promise<Stadsstuk | null> {
  const adres = ADRESSEN[`./kaarten/${station.toUpperCase()}-${naam}.json`];
  if (!adres) return null;
  try {
    const antwoord = await fetch(adres);
    if (!antwoord.ok) return null;
    const { grond, spullen, paden } = (await antwoord.json()) as Pick<Kaartbestand, 'grond' | 'spullen'> & Pick<Grond, 'paden'>;
    return { grond: { ...pakUit(grond), paden }, spullen };
  } catch {
    return null;
  }
}

/**
 * De kaart van een station die met de website meekomt, zodat alles er meteen staat, ook als de server nog moet opstarten.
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
