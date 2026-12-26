import type { RustigeNavigatie } from '../../navigatie';
import type { Navigatie, Plaats } from '../../wereld/typen';
import type { Werk } from '../werk';

/** Kan de navigatie een weg verdeeld over beelden zoeken, dan gebruiken we dat. */
export type Wegennet = Navigatie & { [naam in 'vraagRoute' | 'werk']?: RustigeNavigatie[naam] | undefined };
type Route = Plaats[] | null;

/** Zoveel milliseconden per beeld zoeken we hoogstens. */
const ZOEK_MS = 2;
/** Na zoveel stukjes wachten we niet meer. Dat gebeurt alleen als alles in één keer af moet. */
const MEEST_STUKJES = 200;

/** Zoekt een weg in stukjes, tijdens het bouwen. */
export function* zoekRustig(navigatie: Wegennet, van: Plaats, naar: Plaats): Werk<Route> {
  let uitkomst: { route: Route } | null = null;
  const vraag = navigatie.vraagRoute?.(van, naar).then((route) => void (uitkomst = { route }), () => undefined);
  for (let i = 0; vraag && !uitkomst && i < MEEST_STUKJES; i++) {
    navigatie.werk?.(ZOEK_MS);
    yield;
  }
  // Alles rond deze weg is nu al eens bekeken, dus dit gaat vlug.
  return (uitkomst as { route: Route } | null)?.route ?? navigatie.route(van, naar);
}

/** Zoekt wegen voor mensen. Eerst meteen, en na `gaRustig` verdeeld over beelden: dan komt het antwoord iets later. */
export function maakWegzoeker(navigatie: Wegennet) {
  let rustig = false;
  let open = 0;
  return {
    gaRustig: () => void (rustig = true),
    zoek(van: Plaats, naar: Plaats, klaar: (route: Route) => void) {
      if (!rustig || !navigatie.vraagRoute) return klaar(navigatie.route(van, naar));
      open++;
      const af = (route: Route) => {
        open--;
        klaar(route);
      };
      void navigatie.vraagRoute(van, naar).then(af, () => af(null));
    },
    werk() {
      if (open > 0) navigatie.werk?.(ZOEK_MS);
    },
  };
}

export type Wegzoeker = ReturnType<typeof maakWegzoeker>;
