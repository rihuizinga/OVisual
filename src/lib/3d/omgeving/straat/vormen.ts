import { ShapeUtils, Vector2 } from 'three';
import type { Punt } from '../../spoor/spoorpad';
import { snijBij, snijUit } from './snijUit';
import { oppervlak } from '@/lib/wegen/grenzen';
import { verfVan, type Tint } from './tint';
import { BRUG_HOGER, PEILHOOGTE, type Gronddeel, type Grondvorm } from './typen';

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
export function driehoeken(ringen: readonly Punt[][]): [Punt, Punt, Punt][] {
  const [rand, ...gaten] = ringen.map((ring) => ring.map(([x, z]) => new Vector2(x, z)));
  const punten = ringen.flat();
  return ShapeUtils.triangulateShape(rand!, gaten).map(([a, b, c]) => {
    const vlak: [Punt, Punt, Punt] = [punten[a!]!, punten[b!]!, punten[c!]!];
    return oppervlak(vlak) > 0 ? [vlak[0], vlak[2], vlak[1]] : vlak;
  });
}

interface Snede {
  /** Halve zijde van het vierkant dat overblijft, in meters. */
  straal: number;
  /** Bolle openingen, zoals een trapgat. */
  openingen: readonly Punt[][];
  /** Eigen tint per stuk grond; null is de gewone kleur. */
  tinten?: readonly (Tint | null)[];
}

interface Bak {
  plekken: number[];
  richting: number[];
  verf: number[];
  index: number[];
}

function legIn(bak: Bak, deel: Gronddeel, vlakken: [Punt, Punt, Punt][], tint: Tint | null) {
  const { plekken, richting, verf, index } = bak;
  const [c, s] = legrichting(deel.ringen[0]!);
  const [hoogte, kleur] = [PEILHOOGTE[deel.peil] + (deel.brug ? BRUG_HOGER : 0), verfVan(tint)];
  const eerder = new Map<Punt, number>();
  const punt = (p: Punt) => {
    let nummer = eerder.get(p);
    if (nummer === undefined) {
      eerder.set(p, (nummer = plekken.length / 3));
      plekken.push(p[0], hoogte, p[1]);
      richting.push(c, s);
      verf.push(...kleur);
    }
    return nummer;
  };
  for (const [p, q, r] of vlakken) index.push(punt(p), punt(q), punt(r));
}

/** Voegt alle stukken van dezelfde soort samen tot één vorm. */
export function maakVormen(delen: readonly Gronddeel[], { straal, openingen, tinten }: Snede): Map<Gronddeel['soort'], Grondvorm> {
  const bakken = new Map<Gronddeel['soort'], Bak>();
  delen.forEach((deel, i) => {
    if (!deel.ringen[0]) return;
    const vlakken = snijUit(snijBij(driehoeken(deel.ringen), straal), openingen);
    if (!vlakken.length) return;
    let bak = bakken.get(deel.soort);
    if (!bak) bakken.set(deel.soort, (bak = { plekken: [], richting: [], verf: [], index: [] }));
    legIn(bak, deel, vlakken, tinten?.[i] ?? null);
  });
  return new Map([...bakken].map(([soort, { plekken, richting, verf, index }]) => [soort, {
    plekken: new Float32Array(plekken), richting: new Float32Array(richting),
    verf: new Uint8Array(verf), index: new Uint32Array(index),
  }]));
}
