import type { Haltetrein } from '@/lib/3d/trein/halte/haltetrein';
import { dichtsteDeur } from '@/lib/3d/trein/halte/instapdeur';
import type { Loopdeel } from '@/lib/3d/trein/loopvlakken';
import { opAfstand, type Bestemming, type Bestemmingsgroep } from '../spel/bestemmingen';
import type { Plaats, Stand } from '../typen';

/** Zoveel stoelen proberen we, van dichtbij naar ver. */
const STOELEN = 6;
export const NIET_OVERAL = 'Bij sommige treinen kun je in de app nog niet met een rolstoel instappen.';

/** Een fijne stoel heeft een raam en staat niet dwars bij de deur. */
const fijn = ({ x, z, hoek, gang, raam }: Loopdeel['zitplekken'][number]) =>
  raam !== undefined && Math.abs(Math.sin(Math.atan2(gang.x - x, z - gang.z) - hoek)) > 0.7;

/** Het gangpad naast de dichtstbijzijnde fijne stoelen; zijn die er niet, dan naast elke stoel. */
export function naastStoelen(stoelen: Loopdeel['zitplekken'], ik: Plaats): Stand[] {
  const fijne = stoelen.filter(fijn);
  return opAfstand(fijne.length > 0 ? fijne : stoelen, ik).slice(0, STOELEN).map(({ gang, hoek }) => ({ ...gang, hoek }));
}

/**
 * Waar je heen kunt als je in een trein bent. `na` gebeurt als je bij de stoel bent; `uitleg` zegt waarom je er nu niet uit kunt. Geef
 * `rolstoelplekken` alleen mee voor wie in een rolstoel zit: die gaat daarheen, en niet naar een stoel.
 */
export function vanuitTrein(
  stoelen: Loopdeel['zitplekken'], ik: Plaats, na: () => void, perron: Stand | null, uitleg?: string, rolstoelplekken?: readonly Stand[],
): Bestemmingsgroep[] {
  const eruit: Bestemming[] = perron ? [{ id: 'perron', naam: 'Perron', plekken: [perron], na: () => {} }] : [];
  const zitplaats = { id: 'zitplaats', naam: 'Vrije zitplaats', plekken: naastStoelen(stoelen, ik), na };
  const plek = rolstoelplekken?.length ? [{ id: 'rolstoelplek', naam: 'Rolstoelplek', plekken: [...rolstoelplekken] }] : [];
  const bestemmingen = [...(rolstoelplekken ? plek : [zitplaats]), ...eruit];
  return bestemmingen.length > 0 ? [{ kop: 'Vanuit de trein', bestemmingen, ...(!perron && uitleg && { uitleg }) }] : [];
}

/** De treinen waar je nu in kunt. `wil` gebeurt als je bij de deur bent. Een trein waar je met een rolstoel niet in kunt, staat uit. */
export function vanafPerron(
  treinen: readonly Haltetrein[], ik: Plaats, inRolstoel: boolean, wil: (trein: Haltetrein) => void,
): Bestemmingsgroep[] {
  const bestemmingen = treinen.filter(({ instappen }) => instappen).flatMap((stand): Bestemming[] => {
    const wie = { id: `trein-${stand.rit}`, naam: stand.naam };
    // Net binnen, met de deuren nog dicht: je kunt alvast naar je deur lopen.
    const deur = dichtsteDeur(stand.trein, ik, true, inRolstoel);
    if (!deur) return inRolstoel ? [{ ...wie, plekken: [], wacht: true }] : [];
    return [{ ...wie, plekken: [deur.buiten], na: () => wil(stand) }];
  });
  if (bestemmingen.length === 0) return [];
  const uitleg = bestemmingen.some(({ wacht }) => wacht) && { uitleg: NIET_OVERAL };
  return [{ kop: 'Treinen die er nu staan', ...uitleg, bestemmingen }];
}
