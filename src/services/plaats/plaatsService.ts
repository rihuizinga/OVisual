import type { Coordinaat } from '../ov/types';

/** Plaatsen, straten en adressen van het Kadaster; openbaar en zonder sleutel. */
const BRON = 'https://api.pdok.nl/bzk/locatieserver/search/v3_1';
const SOORTEN = ['gemeente', 'woonplaats', 'buurt', 'weg', 'postcode', 'adres'];
const AANTAL = 5;

export interface Plaats {
  naam: string;
  plek: Coordinaat;
}

interface Antwoord {
  response: { docs: { weergavenaam: string; centroide_ll?: string }[] };
}

async function vraag(pad: string, parameters: Record<string, string>, signal?: AbortSignal): Promise<Antwoord['response']['docs']> {
  const antwoord = await fetch(`${BRON}/${pad}?${new URLSearchParams(parameters)}`, { signal });
  if (!antwoord.ok) throw new Error(`Locatieserver antwoordde met status ${antwoord.status}`);
  return ((await antwoord.json()) as Antwoord).response.docs;
}

/** "POINT(4.64 51.88)" is eerst lengte-, dan breedtegraad. */
export function leesPunt(tekst: string | undefined): Coordinaat | null {
  const getallen = /^POINT\((-?[\d.]+) (-?[\d.]+)\)$/.exec(tekst ?? '');
  return getallen && { lng: Number(getallen[1]), lat: Number(getallen[2]) };
}

export const plaatsService = {
  async zoek(tekst: string, signal?: AbortSignal): Promise<Plaats[]> {
    const gevonden = await vraag(
      'free', { q: tekst, rows: String(AANTAL), fl: 'weergavenaam,centroide_ll', fq: `type:(${SOORTEN.join(' OR ')})` }, signal,
    );
    return gevonden.flatMap(({ weergavenaam, centroide_ll }) => {
      const plek = leesPunt(centroide_ll);
      return plek ? [{ naam: weergavenaam, plek }] : [];
    });
  },

  /** Naam van de buurt onder deze plek, of null boven water en over de grens. */
  async naamVan({ lat, lng }: Coordinaat, signal?: AbortSignal): Promise<string | null> {
    const plek = { lat: lat.toFixed(4), lon: lng.toFixed(4) };
    const gevonden = await vraag('reverse', { ...plek, type: 'woonplaats', rows: '1', fl: 'weergavenaam' }, signal);
    return gevonden[0]?.weergavenaam.split(',')[0] ?? null;
  },
};
