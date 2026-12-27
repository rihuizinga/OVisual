import type { Stationswereld } from '../../station/typen';
import type { Plaats, Stand } from '../../wereld/typen';
import type { Loopwereld } from '../gang/lopen';
import { ver } from '../plek/meten';

/** Van de balie, een ingang of een trap komt iemand aanlopen; niet vlak naast je, en niet van de andere kant van het station. */
const [MINST_M, MEEST_M, LIEFST_M] = [6, 24, 13];
/** De route mag een stuk langer zijn dan de rechte lijn, maar het moet geen halve minuut duren. */
const LANGSTE_M = 30;
const PROBEER = 5;
/** Wie uit beeld kan beginnen, heeft een voorsprong. */
const IN_BEELD_M = 12;

interface Vraag {
  station: Pick<Stationswereld, 'plekken' | 'informatie'>;
  wereld: Pick<Loopwereld, 'navigatie'>;
  /** Komt deze plek nu in beeld? */
  zicht: (plek: Plaats) => boolean;
  naar: Plaats;
}

export const lengte = (route: readonly Plaats[]) => route.slice(1).reduce((som, punt, i) => som + ver(punt, route[i]!), 0);

/** Kiest waar een medewerker vandaan komt, met een looproute die echt bestaat; null als er niets geschikt is. */
export async function kiesBegin({ station: { plekken, informatie }, wereld: { navigatie }, zicht, naar }: Vraag): Promise<Stand | null> {
  const logisch = plekken.filter(({ soort }) => ['ingang', 'trap', 'roltrap', 'lift'].includes(soort));
  const kansen = [...(informatie ? [informatie.loket] : []), ...logisch]
    .filter((plek) => Math.abs(plek.y - naar.y) < 1 && ver(plek, naar) > MINST_M && ver(plek, naar) < MEEST_M)
    .map(({ x, y, z }) => ({ x, y, z, hoek: Math.atan2(naar.x - x, z - naar.z) }))
    .map((plek) => ({ plek, score: Math.abs(ver(plek, naar) - LIEFST_M) + (zicht(plek) ? IN_BEELD_M : 0) }))
    .sort((a, b) => a.score - b.score);
  for (const { plek } of kansen.slice(0, PROBEER)) {
    const route = await navigatie.vraagRoute(plek, naar, { metKaart: true }).catch(() => null);
    if (route && lengte(route) < LANGSTE_M) return plek;
  }
  return null;
}
