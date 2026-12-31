import type { Haltetrein } from '@/lib/3d/trein/halte/haltetrein';
import { dichtsteDeur } from '@/lib/3d/trein/halte/instapdeur';
import type { Loopdeel } from '@/lib/3d/trein/loopvlakken';
import { opAfstand, type Bestemming, type Bestemmingsgroep } from '../spel/bestemmingen';
import type { Navigatie, Plaats, Stand } from '../typen';

/** Zoveel stoelen proberen we, van dichtbij naar ver. */
const STOELEN = 6;
export const NIET_OVERAL = 'Bij sommige treinen kun je in de app nog niet met een rolstoel instappen.';

/** Zo ver loop je door voor een fijnere stoel, en zo lang mag de weg erheen zijn. Een ander dek mag ook. */
const [DOORLOPEN_M, WEG_M] = [10, 16];

type Stoel = Loopdeel['zitplekken'][number];

/** Een goede stoel heeft een raam en staat niet dwars bij de deur. */
const goed = ({ x, z, hoek, gang, raam }: Stoel) =>
  raam !== undefined && Math.abs(Math.sin(Math.atan2(gang.x - x, z - gang.z) - hoek)) > 0.7;

/** Het gangpad naast de dichtstbijzijnde goede stoelen; zijn die er niet, dan naast elke stoel. */
export function naastStoelen(stoelen: Stoel[], ik: Plaats): Stand[] {
  const goede = stoelen.filter(goed);
  const dichtst = opAfstand(goede.length > 0 ? goede : stoelen, ik).slice(0, STOELEN);
  return liefstAlleen(stoelen, dichtst).map(({ gang, hoek }) => ({ ...gang, hoek }));
}

/** Zo ver zit je van wie naast je zit. */
const NAAST_M = 0.6;

/** Eerst de plekken met een vrije stoel ernaast: anders hangt er een schouder in beeld. */
function liefstAlleen(vrij: readonly Stoel[], keuze: readonly Stoel[]): Stoel[] {
  const alleen = (stoel: Stoel) =>
    vrij.some((een) => een !== stoel && Math.abs(een.y - stoel.y) < 0.1 && Math.hypot(een.x - stoel.x, een.z - stoel.z) < NAAST_M);
  return [...keuze.filter(alleen), ...keuze.filter((stoel) => !alleen(stoel))];
}

const lengte = (route: readonly Plaats[]) =>
  route.slice(1).reduce((som, { x, y, z }, i) => som + Math.hypot(x - route[i]!.x, y - route[i]!.y, z - route[i]!.z), 0);

/** Kies je een klapstoel, dan is er vlakbij misschien een vrije plek aan het raam. Null als deze stoel zelf al goed is. */
export function betereStoel(
  stoelen: readonly Stoel[], stoel: Plaats & { id: string }, ik: Plaats, { route }: Pick<Navigatie, 'route'>,
): Stand | null {
  const deze = stoelen.find(({ id }) => id === stoel.id);
  if (!deze || goed(deze)) return null;
  const dichtbij = stoelen.filter((een) => een.fijn && Math.hypot(een.x - ik.x, een.z - ik.z) < DOORLOPEN_M);
  for (const { gang, hoek } of liefstAlleen(stoelen, opAfstand(dichtbij, ik)).slice(0, STOELEN)) {
    const weg = route(ik, gang);
    if (weg && lengte([ik, ...weg]) < WEG_M) return { ...gang, hoek };
  }
  return null;
}

/**
 * Waar je heen kunt als je in een trein bent. `na` gebeurt als je bij de stoel bent; `uitleg` zegt waarom je er nu niet uit kunt. Geef
 * `rolstoelplekken` alleen mee voor wie in een rolstoel zit: die gaat daarheen, en niet naar een stoel.
 */
export function vanuitTrein(
  stoelen: Stoel[], ik: Plaats, na: () => void, perron: Stand | null, uitleg?: string, rolstoelplekken?: readonly Stand[],
): Bestemmingsgroep[] {
  const eruit: Bestemming[] = perron ? [{ id: 'perron', naam: 'Perron', plekken: [perron], na: () => {} }] : [];
  const zitplaats = { id: 'zitplaats', naam: 'Vrije zitplaats', plekken: naastStoelen(stoelen, ik), na };
  const plek = rolstoelplekken?.length ? [{ id: 'rolstoelplek', naam: 'Rolstoelplek', plekken: [...rolstoelplekken] }] : [];
  const bestemmingen = [...(rolstoelplekken ? plek : [zitplaats]), ...eruit];
  return bestemmingen.length > 0 ? [{ kop: 'Vanuit de trein', bestemmingen, ...(!perron && uitleg && { uitleg }) }] : [];
}

/**
 * De treinen waar je nu in kunt en die je nog haalt. `wil` gebeurt als je bij de deur bent. Een trein waar je met een rolstoel
 * niet in kunt, staat uit.
 */
export function vanafPerron(
  treinen: readonly Haltetrein[], ik: Plaats, inRolstoel: boolean, wil: (trein: Haltetrein) => void,
  haalt: (trein: Haltetrein, deur: Stand) => boolean,
): Bestemmingsgroep[] {
  const bestemmingen = treinen.filter(({ instappen }) => instappen).flatMap((stand): Bestemming[] => {
    const wie = { id: `trein-${stand.rit}`, naam: stand.naam };
    // Net binnen, met de deuren nog dicht: je kunt alvast naar je deur lopen.
    const deur = dichtsteDeur(stand.trein, ik, true, inRolstoel);
    if (!deur) return inRolstoel ? [{ ...wie, plekken: [], wacht: true }] : [];
    if (!haalt(stand, deur.buiten)) return [];
    return [{ ...wie, plekken: [deur.buiten], na: () => wil(stand) }];
  });
  if (bestemmingen.length === 0) return [];
  const uitleg = bestemmingen.some(({ wacht }) => wacht) && { uitleg: NIET_OVERAL };
  return [{ kop: 'Treinen die er nu staan', ...uitleg, bestemmingen }];
}

/** De treinen die er staan als je er nu niet mee kunt: je ziet ze wel, met de reden erbij. */
export function alleenKijken(treinen: readonly Haltetrein[], uitleg: string): Bestemmingsgroep[] {
  const bestemmingen = treinen.filter(({ instappen }) => instappen)
    .map(({ rit, naam }): Bestemming => ({ id: `trein-${rit}`, naam, plekken: [], wacht: true }));
  return bestemmingen.length > 0 ? [{ kop: 'Treinen die er nu staan', uitleg, bestemmingen }] : [];
}
