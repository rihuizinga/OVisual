import type { Loopdeel } from '@/lib/3d/trein/loopvlakken';
import { opAfstand, type Bestemming, type Bestemmingsgroep } from '../spel/bestemmingen';
import type { Plaats, Stand } from '../typen';

/** Zoveel stoelen proberen we, van dichtbij naar ver. */
const STOELEN = 6;

/** Het gangpad naast de dichtstbijzijnde stoelen. */
export const naastStoelen = (stoelen: Loopdeel['zitplekken'], ik: Plaats): Stand[] =>
  opAfstand(stoelen, ik).slice(0, STOELEN).map(({ gang, hoek }) => ({ ...gang, hoek }));

/** Waar je heen kunt als je in een trein bent. `na` gebeurt als je bij de stoel bent. */
export function vanuitTrein(stoelen: Loopdeel['zitplekken'], ik: Plaats, na: () => void, perron?: Stand | null): Bestemmingsgroep[] {
  const eruit: Bestemming[] = perron ? [{ id: 'perron', naam: 'Perron', plekken: [perron], na: () => {} }] : [];
  const zitplaats = { id: 'zitplaats', naam: 'Vrije zitplaats', plekken: naastStoelen(stoelen, ik), na };
  return [{ kop: 'Vanuit de trein', bestemmingen: [zitplaats, ...eruit] }];
}
