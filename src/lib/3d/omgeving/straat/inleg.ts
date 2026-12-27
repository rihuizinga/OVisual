import type { Punt } from '../../spoor/spoorpad';
import { isHard } from '../../materiaal/soorten';
import { naasteRand } from '../spullen/naasteRand';
import { maakGolf, type Golf } from './hoogte/golf';
import type { Randvorm } from './randen';
import { hoogteVan, type Gronddeel, type Inleg } from './typen';
import { legrichting } from './vormen';
import { maakZoeker } from './kaart/zoekGrond';

/** Breedte en diepte in meters. Een boomspiegel verschilt in het echt per boom; dit is een gewone maat. */
const MAAT: Record<Inleg['soort'], [number, number]> = { kolk: [0.4, 0.3], putdeksel: [0.78, 0.78], boomspiegel: [1.3, 1.3] };
/** Boven de brug uit, zodat een put op een brug niet flikkert. */
const HOGER = 0.004;
/** Zo ver van een rand draait een kolk nog mee: hij ligt met zijn lange kant langs de stoeprand. */
const BIJ_RAND_M = 1.5;

/** Legt putten, kolken en boomspiegels in de verharding. In gras, in water of onder een gebouw komt er niets. */
export function legInleg(
  inleg: readonly Inleg[], delen: readonly Gronddeel[], golf: Golf = maakGolf(undefined),
): Map<Inleg['soort'], Randvorm> {
  const zoek = maakZoeker(delen);
  const bakken = new Map<Inleg['soort'], { plekken: number[]; uv: number[] }>();
  for (const { soort, plek } of inleg) {
    const deel = zoek(plek);
    if (!deel || !isHard(deel.soort) || deel.peil === 'voet') continue;
    const ring = deel.ringen[0]!;
    const [c, s] = (soort === 'kolk' && naasteRand(plek, ring, BIJ_RAND_M)?.langs) || legrichting(ring);
    const y = hoogteVan(deel) + HOGER;
    let bak = bakken.get(soort);
    if (!bak) bakken.set(soort, (bak = { plekken: [], uv: [] }));
    const [breed, diep] = MAAT[soort];
    // Een eigen begin per boom, zodat niet elk perkje hetzelfde is.
    const [begin, eind] = soort === 'boomspiegel' ? [Math.abs(plek[0] % 7), Math.abs(plek[1] % 7)] : [0, 0];
    for (const [i, j] of [[-0.5, -0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]] as const) {
      const [u, v] = [i * breed, j * diep];
      const punt: Punt = [plek[0] + u * c - v * s, plek[1] + u * s + v * c];
      bak.plekken.push(punt[0], golf.hoogte(punt, y), punt[1]);
      bak.uv.push(u + begin, v + eind);
    }
  }
  return new Map([...bakken].map(([soort, { plekken, uv }]) => {
    const normalen = new Float32Array(plekken.length);
    for (let i = 1; i < normalen.length; i += 3) normalen[i] = 1;
    return [soort, { plekken: new Float32Array(plekken), normalen, uv: new Float32Array(uv) }];
  }));
}
