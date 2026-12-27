import type { Loopwensen, Navigatie, Plaats } from '../wereld/typen';

export type GeenRoute = 'plek onbekend' | 'geen lift bekend' | 'geen kaart' | 'geen weg bekend';

export type Routeantwoord = { route: Plaats[]; reden: null } | { route: null; reden: GeenRoute };

/**
 * Route met een eerlijke reden als hij er niet is. `geen lift bekend`: met trappen kan het wel, maar de kaart kent hier geen lift
 * of helling. Dat betekent niet dat die er in het echt niet is; zeg dat ook zo tegen de reiziger.
 * `geen kaart`: er staat een dicht poortje tussen, met `metKaart` kan het wel.
 */
export function routeMetReden(navigatie: Navigatie, van: Plaats, naar: Plaats, wensen: Loopwensen = {}): Routeantwoord {
  const route = navigatie.route(van, naar, wensen);
  if (route) return { route, reden: null };
  if (!navigatie.vloerBij(van) || !navigatie.vloerBij(naar)) return { route: null, reden: 'plek onbekend' };
  const metKaart = !wensen.metKaart && navigatie.route(van, naar, { ...wensen, metKaart: true }) !== null;
  if (metKaart) return { route: null, reden: 'geen kaart' };
  const metTrap = (wensen.zonderTrappen || wensen.rolstoel) === true && navigatie.route(van, naar) !== null;
  return { route: null, reden: metTrap ? 'geen lift bekend' : 'geen weg bekend' };
}
