import type { Voorziening } from '../../src/services/ov/types.ts';
import { metCache } from '../cache.ts';
import { haalNs } from './nsClient.ts';

interface NsUren {
  dayOfWeek: number;
  startTime?: string;
  endTime?: string;
  closesNextDay?: boolean;
}

export interface NsPlaats {
  type: string;
  name: string;
  categories?: string[];
  primaryColor?: string;
  openingHours?: NsUren[];
  locations: { name?: string; description?: string; lat?: number; lng?: number; openingHours?: NsUren[] }[];
}

const DAG_MS = 24 * 60 * 60 * 1000;
const SOORTEN = ['station-retail', 'stationfacility'];

function kiesSoort({ type, categories = [] }: NsPlaats): Voorziening['soort'] {
  if (type !== 'station-retail') return 'dienst';
  return categories.includes('station-foodAndDrink') ? 'eten' : 'winkel';
}

const leesUren = (uren: NsUren[]): Voorziening['uren'] =>
  uren.flatMap(({ dayOfWeek: dag, startTime: van, endTime: tot, closesNextDay = false }) =>
    van && tot ? [{ dag, van, tot, volgendeDag: closesNextDay }] : [],
  );

/** Maakt van elke vestiging één voorziening. Zwart is bij NS de standaardkleur en zegt dus niets. */
export function leesVoorzieningen(plaatsen: NsPlaats[]): Voorziening[] {
  return plaatsen
    .filter(({ type }) => SOORTEN.includes(type))
    .flatMap((plaats) =>
      plaats.locations.map((vestiging, i) => {
        const { lat, lng, description = '', openingHours = plaats.openingHours ?? [] } = vestiging;
        const kleur = plaats.primaryColor?.toLowerCase();
        return {
          id: `${plaats.name}-${i + 1}`,
          naam: plaats.name,
          soort: kiesSoort(plaats),
          plek: lat && lng ? { lat, lng } : null,
          omschrijving: description,
          kleur: kleur && /^[0-9a-f]{6}$/.test(kleur) && kleur !== '000000' ? `#${kleur}` : null,
          uren: leesUren(openingHours),
        };
      }),
    );
}

/** Winkels en diensten van een station. Verandert zelden, dus één keer per dag ophalen is genoeg. */
export const haalVoorzieningen = metCache(async (station) => {
  const { payload } = await haalNs<{ payload: NsPlaats[] }>('/places-api/v2/places', { station_code: station, limit: '100', lang: 'nl' });
  return leesVoorzieningen(payload);
}, DAG_MS);
