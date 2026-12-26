import type { Plaats, Trede, Vloer } from '../wereld/typen';
import { inRand, naarRand, totRand2, type Rand } from './rand';
import { MAX_STAP_M, type Staan } from './staan';

/** Wat een personage nodig heeft om zijn voeten op de treden te zetten. */
export interface Traptreden extends Pick<Trede, 'optrede' | 'aantrede'> {
  /** Hoogte waar een voet op deze plek komt: een trede, of de vloer ervoor en erna. */
  hoogte: (x: number, z: number) => number;
}

/** De voorste voet is er eerder dan jijzelf. */
const VOORAF_M = 1;

interface Trapdeel {
  rand: Rand;
  hoogte: Vloer['hoogte'];
  trede: NonNullable<Vloer['trede']>;
}

/** Een korte lijst van alleen de trappen: sneller dan voor elke voet de vloeren langsgaan. */
export function maakTreden({ ondergrond }: Staan) {
  const trappen = new Set<Trapdeel>();

  function voegToe(vloeren: readonly Vloer[]): () => void {
    const delen = vloeren.flatMap(({ vlak, hoogte, trede }) => (trede ? [{ rand: naarRand(vlak), hoogte, trede }] : []));
    delen.forEach((deel) => trappen.add(deel));
    return () => delen.forEach((deel) => trappen.delete(deel));
  }

  function trapBij({ x, y, z }: Plaats): Traptreden | null {
    let [beste, afstand]: [Trapdeel | null, number] = [null, VOORAF_M * VOORAF_M];
    for (const trap of trappen) {
      if (Math.abs(trap.hoogte(x, z) - y) > MAX_STAP_M) continue;
      const ver = inRand(trap.rand, x, z) ? 0 : totRand2(trap.rand, x, z);
      if (ver <= afstand) [beste, afstand] = [trap, ver];
    }
    if (!beste) return null;
    const { rand, trede } = beste;
    const { optrede, aantrede } = trede(x, z);
    const hoogte = (vx: number, vz: number) => {
      if (inRand(rand, vx, vz)) return trede(vx, vz).hoogte;
      const vloer = ondergrond(vx, vz, y)?.deel.vloer;
      return vloer ? vloer.hoogte(vx, vz) : trede(vx, vz).hoogte;
    };
    return { hoogte, optrede, aantrede };
  }

  return { voegToe, trapBij };
}
