import { isHard } from '../../materiaal/soorten';
import type { Punt } from '../../spoor/spoorpad';
import type { Randvorm } from './randen';
import { BRUG_HOGER, PEILHOOGTE, type Gronddeel, type Inleg } from './typen';
import { legrichting } from './vormen';

/** Breedte en diepte in meters. Een boomspiegel verschilt in het echt per boom; dit is een gewone maat. */
const MAAT: Record<Inleg['soort'], [number, number]> = { kolk: [0.4, 0.3], putdeksel: [0.78, 0.78], boomspiegel: [1.3, 1.3] };
/** Boven de brug uit, zodat een put op een brug niet flikkert. */
const HOGER = 0.004;
const VAK_M = 20;
/** Zo ver van een rand draait een kolk nog met die rand mee. */
const BIJ_RAND_M = 1.5;

export function ligtIn([x, z]: Punt, ringen: readonly Punt[][]): boolean {
  let binnen = false;
  for (const ring of ringen) {
    ring.forEach(([ax, az], i) => {
      const [bx, bz] = ring[(i + 1) % ring.length]!;
      if (az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * (bx - ax)) binnen = !binnen;
    });
  }
  return binnen;
}

/** Verdeelt de grond in vakken, zodat elke put maar een paar stukken hoeft te bekijken. */
function maakZoeker(delen: readonly Gronddeel[]): (plek: Punt) => Gronddeel | null {
  const vakken = new Map<string, Gronddeel[]>();
  const vak = (waarde: number) => Math.floor(waarde / VAK_M);
  for (const deel of delen) {
    let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const [x, z] of deel.ringen[0]!) [x0, x1, z0, z1] = [Math.min(x0, x), Math.max(x1, x), Math.min(z0, z), Math.max(z1, z)];
    for (let i = vak(x0); i <= vak(x1); i++) {
      for (let j = vak(z0); j <= vak(z1); j++) {
        const lijst = vakken.get(`${i}_${j}`);
        if (lijst) lijst.push(deel);
        else vakken.set(`${i}_${j}`, [deel]);
      }
    }
  }
  return (plek) => {
    const hier = (vakken.get(`${vak(plek[0])}_${vak(plek[1])}`) ?? []).filter(({ ringen }) => ligtIn(plek, ringen));
    return hier.find(({ brug }) => brug) ?? hier[0] ?? null;
  };
}

/** Richting van de dichtstbijzijnde zijde, want een kolk ligt met zijn lange kant langs de stoeprand. */
function langsRand([x, z]: Punt, ring: readonly Punt[]): [number, number] | null {
  let [beste, dichtst]: [[number, number] | null, number] = [null, BIJ_RAND_M];
  ring.forEach(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length]!;
    const [dx, dz] = [bx - ax, bz - az];
    const lengte = Math.hypot(dx, dz);
    if (lengte < 0.3) return;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lengte ** 2));
    const afstand = Math.hypot(ax + t * dx - x, az + t * dz - z);
    if (afstand < dichtst) [beste, dichtst] = [[dx / lengte, dz / lengte], afstand];
  });
  return beste;
}

/** Legt putten, kolken en boomspiegels in de verharding. In gras, in water of onder een gebouw komt er niets. */
export function legInleg(inleg: readonly Inleg[], delen: readonly Gronddeel[]): Map<Inleg['soort'], Randvorm> {
  const zoek = maakZoeker(delen);
  const bakken = new Map<Inleg['soort'], { plekken: number[]; uv: number[] }>();
  for (const { soort, plek } of inleg) {
    const deel = zoek(plek);
    if (!deel || !isHard(deel.soort) || deel.peil === 'voet') continue;
    const ring = deel.ringen[0]!;
    const [c, s] = (soort === 'kolk' && langsRand(plek, ring)) || legrichting(ring);
    const y = PEILHOOGTE[deel.peil] + (deel.brug ? BRUG_HOGER : 0) + HOGER;
    let bak = bakken.get(soort);
    if (!bak) bakken.set(soort, (bak = { plekken: [], uv: [] }));
    const [breed, diep] = MAAT[soort];
    // Een eigen begin per boom, zodat niet elk perkje hetzelfde is.
    const [begin, eind] = soort === 'boomspiegel' ? [Math.abs(plek[0] % 7), Math.abs(plek[1] % 7)] : [0, 0];
    for (const [i, j] of [[-0.5, -0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]] as const) {
      const [u, v] = [i * breed, j * diep];
      bak.plekken.push(plek[0] + u * c - v * s, y, plek[1] + u * s + v * c);
      bak.uv.push(u + begin, v + eind);
    }
  }
  return new Map([...bakken].map(([soort, { plekken, uv }]) => {
    const normalen = new Float32Array(plekken.length);
    for (let i = 1; i < normalen.length; i += 3) normalen[i] = 1;
    return [soort, { plekken: new Float32Array(plekken), normalen, uv: new Float32Array(uv) }];
  }));
}
