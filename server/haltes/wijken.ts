import { afstandM } from '../../src/lib/afstand.ts';
import type { Coordinaat, Halte } from '../../src/services/ov/types.ts';
import { metCache } from '../cache.ts';
import { haalPdok } from '../pdok/haalPdok.ts';
import { woorden } from '../woorden.ts';
import { haltesBij } from './zoekHaltes.ts';

const BRON = 'https://api.pdok.nl/bzk/locatieserver/search/v3_1/free';
const LOOPAFSTAND_M = 1000;
const MIN_LETTERS = 4;

interface Gebied {
  type: string;
  woonplaatsnaam?: string;
  wijknaam?: string;
  buurtnaam?: string;
  centroide_ll?: string;
}

/** "Wijk 07 Scheveningen" is op straat gewoon Scheveningen. */
function gebiedsnaam({ type, woonplaatsnaam, wijknaam, buurtnaam }: Gebied): string {
  return ({ woonplaats: woonplaatsnaam, wijk: wijknaam, buurt: buurtnaam }[type] ?? '').replace(/^Wijk \d+ /, '');
}

function leesPlek(punt = ''): Coordinaat | null {
  const [, lng, lat] = /^POINT\((-?[\d.]+) (-?[\d.]+)\)$/.exec(punt) ?? [];
  return lat && lng ? { lat: Number(lat), lng: Number(lng) } : null;
}

const haalGebieden = metCache(async (tekst: string) => {
  const vraag = new URLSearchParams({
    q: tekst, rows: '5', fl: 'type,woonplaatsnaam,wijknaam,buurtnaam,centroide_ll', fq: 'type:(woonplaats OR wijk OR buurt)',
  });
  const { response } = await haalPdok<{ response: { docs: Gebied[] } }>(`${BRON}?${vraag}`, { pogingen: 1, wachttijdMs: 2500 });
  return response.docs;
}, 24 * 60 * 60 * 1000);

/** Dorpen en wijken zonder halte met die naam, zoals Scheveningen: de bekendste haltes op loopafstand. */
export async function haltesInWijk(tekst: string, aantal: number): Promise<Halte[]> {
  const gezocht = woorden(tekst);
  if (gezocht.join('').length < MIN_LETTERS) return [];
  // Lukt dit niet, dan is er gewoon niets gevonden.
  const gebieden = await haalGebieden(gezocht.join(' ')).catch(() => []);
  const passend = gebieden.flatMap((gebied) => {
    const [naam, plek] = [gebiedsnaam(gebied), leesPlek(gebied.centroide_ll)];
    return plek && gezocht.every((deel) => woorden(naam).includes(deel)) ? [{ naam, plek }] : [];
  });
  const dichtst = (plek: Coordinaat) =>
    passend.map((gebied) => ({ ...gebied, afstand: afstandM(gebied.plek, plek) })).sort((a, b) => a.afstand - b.afstand)[0];
  return haltesBij((plek) => (dichtst(plek)?.afstand ?? Infinity) <= LOOPAFSTAND_M, aantal)
    .map(({ halte, plek }) => ({ ...halte, toelichting: `bij ${dichtst(plek)!.naam}` }));
}
