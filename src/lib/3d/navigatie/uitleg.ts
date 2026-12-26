import type { Loopwensen, Navigatie, Plaats } from '../wereld/typen';

export type GeenRoute = 'plek onbekend' | 'geen lift bekend' | 'geen weg bekend';

export type Routeantwoord = { route: Plaats[]; reden: null } | { route: null; reden: GeenRoute };

/**
 * Route met een eerlijke reden als hij er niet is. `geen lift bekend`: met trappen kan het wel, maar de kaart kent hier geen lift
 * of helling. Dat betekent niet dat die er in het echt niet is; zeg dat ook zo tegen de reiziger.
 */
export function routeMetReden(navigatie: Navigatie, van: Plaats, naar: Plaats, wensen: Loopwensen = {}): Routeantwoord {
  if (!navigatie.vloerBij(van) || !navigatie.vloerBij(naar)) return { route: null, reden: 'plek onbekend' };
  const route = navigatie.route(van, naar, wensen);
  if (route) return { route, reden: null };
  const metTrap = wensen.zonderTrappen === true && navigatie.route(van, naar) !== null;
  return { route: null, reden: metTrap ? 'geen lift bekend' : 'geen weg bekend' };
}
