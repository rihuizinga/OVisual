import type { Loopdeel } from '@/lib/3d/trein/loopvlakken';
import { opAfstand, type Bestemming, type Bestemmingsgroep } from '../spel/bestemmingen';
import type { Plaats, Stand } from '../typen';

/** Zoveel stoelen proberen we, van dichtbij naar ver. */
const STOELEN = 6;

/** Een fijne stoel heeft een raam en staat niet dwars bij de deur. */
const fijn = ({ x, z, hoek, gang, raam }: Loopdeel['zitplekken'][number]) =>
  raam !== undefined && Math.abs(Math.sin(Math.atan2(gang.x - x, z - gang.z) - hoek)) > 0.7;

/** Het gangpad naast de dichtstbijzijnde fijne stoelen; zijn die er niet, dan naast elke stoel. */
export function naastStoelen(stoelen: Loopdeel['zitplekken'], ik: Plaats): Stand[] {
  const fijne = stoelen.filter(fijn);
  return opAfstand(fijne.length > 0 ? fijne : stoelen, ik).slice(0, STOELEN).map(({ gang, hoek }) => ({ ...gang, hoek }));
}

/** Waar je heen kunt als je in een trein bent. `na` gebeurt als je bij de stoel bent; `uitleg` zegt waarom je er nu niet uit kunt. */
export function vanuitTrein(
  stoelen: Loopdeel['zitplekken'], ik: Plaats, na: () => void, perron: Stand | null, uitleg?: string,
): Bestemmingsgroep[] {
  const eruit: Bestemming[] = perron ? [{ id: 'perron', naam: 'Perron', plekken: [perron], na: () => {} }] : [];
  const zitplaats = { id: 'zitplaats', naam: 'Vrije zitplaats', plekken: naastStoelen(stoelen, ik), na };
  return [{ kop: 'Vanuit de trein', bestemmingen: [zitplaats, ...eruit], ...(!perron && uitleg && { uitleg }) }];
}
