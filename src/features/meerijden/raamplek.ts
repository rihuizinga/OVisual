import type { Treinwereld } from '@/lib/3d/trein/treinwereld';

type Zitplek = Treinwereld['zitplekken'][number];

export interface Raamplek {
  /** Meters achter de neus. */
  langs: number;
  /** Rechts in de rijrichting is positief. */
  opzij: number;
  /** Ooghoogte boven het spoor. */
  hoogte: number;
}

/** Van de vloer tot je ogen als je zit. */
const OOGHOOGTE_M = 1.22;
/** Je zit iets voor de rugleuning. */
const NAAR_VOREN_M = 0.12;

/** Een plek bij het raam die vooruit kijkt, rechts in de rijrichting en zo dicht mogelijk bij het midden van de trein. */
export function kiesRaamplek(plekken: readonly Pick<Zitplek, 'x' | 'y' | 'z' | 'hoek'>[], lengte: number): Raamplek | null {
  // In de trein loopt x naar achteren; wie vooruit kijkt, kijkt dus naar -x. Rechts in de rijrichting is dan -z.
  const vooruit = plekken.filter(({ hoek, z }) => Math.sin(hoek) < -0.9 && z < 0);
  if (!vooruit.length) return null;
  const buitenste = Math.min(...vooruit.map(({ z }) => z));
  const [beste] = vooruit
    .filter(({ z }) => z < buitenste + 0.15)
    .sort((a, b) => b.y - a.y || Math.abs(a.x - lengte / 2) - Math.abs(b.x - lengte / 2));
  return { langs: beste!.x - NAAR_VOREN_M, opzij: -beste!.z, hoogte: beste!.y + OOGHOOGTE_M };
}
