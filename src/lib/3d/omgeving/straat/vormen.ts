import { ShapeUtils, Vector2 } from 'three';
import type { Punt } from '../../spoor/spoorpad';
import type { Driehoek } from './snijUit';
import { oppervlak } from '@/lib/wegen/grenzen';
import type { Golf } from './hoogte/golf';
import { verfVan, type Tint } from './tint';
import { hoogteVan, type Gronddeel, type Grondvorm } from './typen';

/**
 * Richting waarin stenen liggen: die van de lange zijden, op een kwartslag na. Vier keer de hoek maakt evenwijdige en
 * haakse zijden gelijk, dus samen wijzen ze één kant op.
 */
export function legrichting(ring: readonly Punt[]): [number, number] {
  let [c, s] = [0, 0];
  ring.forEach(([x, z], i) => {
    const [u, w] = ring[(i + 1) % ring.length]!;
    const [lengte, hoek] = [Math.hypot(u - x, w - z), 4 * Math.atan2(w - z, u - x)];
    c += lengte * Math.cos(hoek);
    s += lengte * Math.sin(hoek);
  });
  const hoek = Math.atan2(s, c) / 4;
  return [Math.cos(hoek), Math.sin(hoek)];
}

/** Driehoeken van één stuk grond, met de bovenkant naar boven. */
export function driehoeken(ringen: readonly Punt[][]): Driehoek[] {
  const [rand, ...gaten] = ringen.map((ring) => ring.map(([x, z]) => new Vector2(x, z)));
  const punten = ringen.flat();
  return ShapeUtils.triangulateShape(rand!, gaten).map(([a, b, c]) => {
    const vlak: Driehoek = [punten[a!]!, punten[b!]!, punten[c!]!];
    return oppervlak(vlak) > 0 ? [vlak[0], vlak[2], vlak[1]] : vlak;
  });
}

/** Stuk grond dat al in driehoeken is gedeeld en zijn kleur kent. */
export interface Legdeel {
  deel: Gronddeel;
  vlakken: readonly Driehoek[];
  richting: readonly [number, number];
  tint: Tint | null;
}

const kwadraat = (afstand: number) => afstand * afstand;

/** Raakt de omhullende rechthoek van een driehoek of zijde aan de cirkel? */
export function inCirkel(punten: readonly Punt[], [x, z]: Punt, straal: number): boolean {
  let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const [a, b] of punten) [x0, x1, z0, z1] = [Math.min(x0, a), Math.max(x1, a), Math.min(z0, b), Math.max(z1, b)];
  return kwadraat(Math.max(x0 - x, 0, x - x1)) + kwadraat(Math.max(z0 - z, 0, z - z1)) < kwadraat(straal);
}

interface Bak {
  plekken: number[];
  richting: number[];
  verf: number[];
  index: number[];
}

function legIn(bak: Bak, { deel, richting: [c, s], tint }: Legdeel, vlakken: readonly Driehoek[], golf: Golf) {
  const { plekken, richting, verf, index } = bak;
  const [peil, kleur] = [hoogteVan(deel), verfVan(tint)];
  const eerder = new Map<Punt, number>();
  const punt = (p: Punt) => {
    let nummer = eerder.get(p);
    if (nummer === undefined) {
      eerder.set(p, (nummer = plekken.length / 3));
      plekken.push(p[0], golf.hoogte(p, peil, deel.peil === 'water'), p[1]);
      richting.push(c, s);
      verf.push(...kleur);
    }
    return nummer;
  };
  for (const [p, q, r] of vlakken) index.push(punt(p), punt(q), punt(r));
}

/** Voegt alles van dezelfde soort binnen de cirkel samen tot één vorm. */
export function maakVormen(
  delen: readonly Legdeel[], midden: Punt, straal: number, golf: Golf,
): Map<Gronddeel['soort'], Grondvorm> {
  const bakken = new Map<Gronddeel['soort'], Bak>();
  for (const legdeel of delen) {
    const { soort, ringen } = legdeel.deel;
    if (!inCirkel(ringen[0]!, midden, straal)) continue;
    const vlakken = legdeel.vlakken.filter((vlak) => inCirkel(vlak, midden, straal));
    if (!vlakken.length) continue;
    let bak = bakken.get(soort);
    if (!bak) bakken.set(soort, (bak = { plekken: [], richting: [], verf: [], index: [] }));
    legIn(bak, legdeel, vlakken, golf);
  }
  return new Map([...bakken].map(([soort, { plekken, richting, verf, index }]) => [soort, {
    plekken: new Float32Array(plekken), richting: new Float32Array(richting),
    verf: new Uint8Array(verf), index: new Uint32Array(index),
  }]));
}
