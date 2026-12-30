import type { Coordinaat } from '../ov/types';

export type Pleksoort =
  | 'pakket' | 'brievenbus' | 'container' | 'supermarkt' | 'winkel' | 'eten' | 'apotheek' | 'zorg' | 'geld' | 'hotel' | 'uitje' | 'sport'
  | 'school' | 'auto' | 'overheid';

/** Een winkel, brievenbus of iets anders waar je naar kunt zoeken. */
export interface Zoekplek {
  soort: Pleksoort;
  /** Leeg bij een brievenbus of container. */
  naam: string;
  adres: string;
  plek: Coordinaat;
}

/**
 * Alle wegen en paden, geknipt bij elke kruising. Per stuk: 1 voor een trap en anders 0, het begin in honderdduizendsten van een graad,
 * en dan stapjes.
 */
export interface Wegen {
  wegen: readonly (readonly number[])[];
}

const ADRESSEN = import.meta.glob<string>('./zoekkaart/*.json', { query: '?url', import: 'default', eager: true });

async function haal<T>(bestand: string, signal?: AbortSignal): Promise<T | null> {
  const adres = ADRESSEN[`./zoekkaart/${bestand}.json`];
  if (!adres) return null;
  const antwoord = await fetch(adres, { signal });
  if (!antwoord.ok) throw new Error(`${bestand} gaf status ${antwoord.status}`);
  return (await antwoord.json()) as T;
}

type Rij = [soort: Pleksoort, naam: string, adres: string, lat: number, lng: number];

export const zoekkaart = {
  /** Waar je rond dit station naar kunt zoeken; leeg als we dat niet weten. */
  async plekken(station: string, signal?: AbortSignal): Promise<Zoekplek[]> {
    const kaart = await haal<{ plekken: Rij[] }>(`${station}-plekken`, signal);
    return (kaart?.plekken ?? []).map(([soort, naam, adres, lat, lng]) => ({ soort, naam, adres, plek: { lat, lng } }));
  },
  /** Het wegennet waar we de weg op zoeken; null als dat er niet is. */
  wegen: (station: string) => haal<Wegen>(`${station}-wegen`),
};
