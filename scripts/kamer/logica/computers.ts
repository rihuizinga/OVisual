import type { Computer, Stand, Verhuisd } from '../typen.ts';
import { drukte, type Drukte, SAMEN } from './drukte.ts';
import { prioSleutel } from './prio.ts';
import { isNieuw } from './elders.ts';
import type { Werkstand } from './status.ts';

/** Een computer die zo lang niets liet horen, bestaat niet meer. Dan staat hij ook niet meer in de kast. */
const WEG_NA = 12 * 60 * 60_000;
const MAX_COMPUTERS = 24;

/** Zo'n document heet naar de rol: `computer-personage`. Welke rollen dat zijn, staat nergens vast. */
export const sleutelUit = (id: string) => /^computer-([a-z0-9][a-z0-9-]{0,30})$/.exec(id)?.[1];

/** De naam van een rol bij zo'n sleutel. Een rol die we nog niet kennen, krijgt gewoon een hoofdletter. */
export const rolBij = (sleutel: string, rollen: string[]) =>
  rollen.find((rol) => prioSleutel(rol) === sleutel) ?? sleutel[0]!.toUpperCase() + sleutel.slice(1).replaceAll('-', ' ');

/** Een meting zegt ook sinds wanneer de computer er is: sinds het oudste teken dat we kennen. */
export function verhuisdUit(rol: string, { tijd, uur, uit }: Computer, eerder?: Pick<Verhuisd, 'sinds'>): Verhuisd {
  const sinds = [tijd, uur?.[0]?.[0] ?? tijd, eerder?.sinds ?? tijd].sort((a, b) => Date.parse(a) - Date.parse(b))[0]!;
  return { rol, sinds, laatst: tijd, ...(uit && { uit }) };
}

export interface Computervak {
  naam: string;
  soort: Drukte;
}

/** Welke computers in de kast staan: eerst de gezamenlijke, dan ieders eigen, en wat uit staat achteraan. */
export function computervakken(stand: Stand, metingen: Map<string, Computer>, standen: Werkstand[], nu: number): Computervak[] {
  const vakken = (stand.eigen ?? []).flatMap(({ rol, laatst, uit, kaal }): Computervak[] => {
    if (kaal) return [];
    const meting = metingen.get(rol);
    if (nu - Date.parse(meting?.tijd ?? laatst) > WEG_NA) return [];
    const klaar = standen.some((werk) => werk.rol === rol && werk.bord === 'Klaar');
    return [{ naam: rol, soort: meting ? drukte(meting, nu, { klaar }) : uit ? 'uit' : 'leeg' }];
  });
  // Wie net begint heeft al een plek in de kast, ook al is er nog geen meting.
  const nieuw = standen.filter(
    ({ taak, rol }) => isNieuw(taak) && nu - Date.parse(taak.begonnen) <= WEG_NA && !vakken.some((v) => v.naam === rol),
  );
  vakken.push(...nieuw.map(({ rol }): Computervak => ({ naam: rol, soort: 'leeg' })));
  const opNaam = vakken.sort((a, b) => Number(a.soort === 'uit') - Number(b.soort === 'uit') || a.naam.localeCompare(b.naam));
  return [{ naam: SAMEN, soort: drukte(metingen.get(SAMEN), nu) }, ...opNaam.slice(0, MAX_COMPUTERS)];
}
