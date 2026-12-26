import type { RustigeNavigatie } from '../../navigatie';
import type { Navigatie, Plaats } from '../../wereld/typen';
import type { Werk } from '../werk';

/** Kan de navigatie een weg verdeeld over beelden zoeken, dan gebruiken we dat. */
export type Wegennet = Navigatie & { [naam in 'vraagRoute' | 'werk']?: RustigeNavigatie[naam] | undefined };
type Route = Plaats[] | null;

export const lengte = (route: readonly Plaats[]): number =>
  route.slice(1).reduce((som, { x, z }, i) => som + Math.hypot(x - route[i]!.x, z - route[i]!.z), 0);

/** Zoveel milliseconden per beeld zoeken we hoogstens. */
const ZOEK_MS = 2;
/** Na zoveel stukjes wachten we niet meer. Dat gebeurt alleen als alles in één keer af moet. */
const MEEST_STUKJES = 200;

/** Zoekt een weg in stukjes, tijdens het bouwen. */
export function* zoekRustig(navigatie: Wegennet, van: Plaats, naar: Plaats): Werk<Route> {
  let uitkomst: { route: Route } | null = null;
  const vraag = navigatie.vraagRoute?.(van, naar, REIZIGER).then((route) => void (uitkomst = { route }), () => undefined);
  for (let i = 0; vraag && !uitkomst && i < MEEST_STUKJES; i++) {
    navigatie.werk?.(ZOEK_MS);
    yield;
  }
  // Alles rond deze weg is nu al eens bekeken, dus dit gaat vlug.
  return (uitkomst as { route: Route } | null)?.route ?? navigatie.route(van, naar, REIZIGER);
}

/** Reizigers hebben een kaartje: zij mogen ook door de poortjes van het station die voor jou nog dicht zijn. */
export const REIZIGER = { metKaart: true };
const [STAPJE_M, STAPJES, KANTEN] = [0.2, 7, 8];

/** Midden in een smal poortje begint soms geen enkele weg. Dit zijn de plekken net erbuiten, waar je recht naartoe kunt stappen. */
function buitenPoortje(navigatie: Navigatie, van: Plaats): Plaats[] {
  if (navigatie.vloerBij(van)?.soort !== 'deur') return [];
  return Array.from({ length: KANTEN }, (_, i) => (i * 2 * Math.PI) / KANTEN).flatMap((hoek) => {
    let plek = van;
    for (let i = 0; i < STAPJES; i++) {
      plek = navigatie.stap(plek, Math.sin(hoek) * STAPJE_M, -Math.cos(hoek) * STAPJE_M);
      if (navigatie.vloerBij(plek)?.soort !== 'deur') return [plek];
    }
    return [];
  });
}

/** Zoekt wegen voor mensen. Eerst meteen, en na `gaRustig` verdeeld over beelden: dan komt het antwoord iets later. */
export function maakWegzoeker(navigatie: Wegennet) {
  let rustig = false;
  let open = 0;
  /** De kortste weg vanaf net buiten het poortje. */
  function viaBuiten(van: Plaats, naar: Plaats): Route {
    const wegen = buitenPoortje(navigatie, van).flatMap((plek) => {
      const route = navigatie.route(plek, naar, REIZIGER);
      return route ? [[van, ...route]] : [];
    });
    return wegen.sort((a, b) => lengte(a) - lengte(b))[0] ?? null;
  }
  return {
    gaRustig: () => void (rustig = true),
    zoek(van: Plaats, naar: Plaats, klaar: (route: Route) => void) {
      if (!rustig || !navigatie.vraagRoute) return klaar(navigatie.route(van, naar, REIZIGER) ?? viaBuiten(van, naar));
      open++;
      const af = (route: Route) => {
        open--;
        klaar(route ?? viaBuiten(van, naar));
      };
      void navigatie.vraagRoute(van, naar, REIZIGER).then(af, () => af(null));
    },
    werk() {
      if (open > 0) navigatie.werk?.(ZOEK_MS);
    },
  };
}

export type Wegzoeker = ReturnType<typeof maakWegzoeker>;
