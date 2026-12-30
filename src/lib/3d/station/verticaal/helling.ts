import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';
import type { Bouwplaats } from '../basis/bouwplaats';
import { doos, type Verf, type Vorm } from '../basis/vormen';
import type { Trede } from '../../wereld/typen';

/** Schuine verbinding tussen twee vloeren, van boven naar beneden beschreven, in het stelsel van het station. */
export interface Helling {
  id: string;
  /** Midden van de bovenste en de onderste rand. */
  boven: Punt;
  onder: Punt;
  yBoven: number;
  yOnder: number;
  breed: number;
  sporen?: readonly string[];
  /** Vloeren waar de uiteinden op uitkomen. */
  vloerBoven: string;
  vloerOnder: string;
}

/** Vloeren steken zo ver in elkaar, zodat je zonder sprong oversteekt. */
export const OVERLAP_M = 0.4;
/** Onder een trap die lager is dan dit kun je niet staan. */
const STAHOOGTE_M = 2.3;

/** Knikpunten: afstand vanaf de bovenrand en hoogte. */
export type Loop = readonly (readonly [weg: number, y: number])[];

export function hoogteOp(loop: Loop, weg: number): number {
  const i = Math.max(
    1,
    loop.findIndex(([w]) => w >= weg),
  );
  const [a, b] = weg >= loop.at(-1)![0] ? [loop.at(-1)!, loop.at(-1)!] : [loop[i - 1]!, loop[i]!];
  const deel = b[0] === a[0] ? 0 : Math.max(0, (weg - a[0]) / (b[0] - a[0]));
  return a[1] + (b[1] - a[1]) * deel;
}

/** Maten en richtingen van een helling, met een omrekening van "opzij, weg" naar het stelsel. */
export function meet({ boven, onder, breed }: Pick<Helling, 'boven' | 'onder' | 'breed'>) {
  const [dv, du] = [onder[0] - boven[0], onder[1] - boven[1]];
  const lengte = Math.hypot(dv, du);
  const [rv, ru] = [dv / lengte, du / lengte];
  const naar = (opzij: number, weg: number): Punt => [boven[0] + rv * weg + ru * opzij, boven[1] + ru * weg - rv * opzij];
  const strook = (van: number, tot: number, halfbreed = breed / 2): Punt[] => [
    naar(-halfbreed, van),
    naar(halfbreed, van),
    naar(halfbreed, tot),
    naar(-halfbreed, tot),
  ];
  /** Vormen worden gebouwd met de looprichting langs +z en opzij langs +x. */
  const matrix = new THREE.Matrix4().makeRotationY(Math.atan2(rv, ru)).setPosition(boven[0], 0, boven[1]);
  /** Graden: kijkrichting als je naar beneden loopt. */
  const omlaag = THREE.MathUtils.radToDeg(Math.atan2(rv, -ru));
  return { lengte, naar, strook, matrix, omlaag };
}

export function zetNeer(plaats: Bouwplaats, matrix: THREE.Matrix4, vormen: readonly Vorm[]) {
  for (const vorm of vormen) vorm.applyMatrix4(matrix);
  plaats.lak(...vormen);
}

/** Blok langs een schuin stuk, zoals een leuning, wang of glasplaat. */
export function schuin(loop: Loop, x: number, dik: number, hoog: number, boven: number, stijl: Verf): Vorm[] {
  return loop.slice(1).map(([w1, y1], i) => {
    const [w0, y0] = loop[i]!;
    const [lengte, hoek] = [Math.hypot(w1 - w0, y1 - y0), Math.atan2(y1 - y0, w1 - w0)];
    return doos([dik, hoog, lengte + 0.01], [x, (y0 + y1) / 2 + boven, (w0 + w1) / 2], stijl, {
      draai: [-THREE.MathUtils.radToDeg(hoek), 0, 0],
    });
  });
}

/** Loopvloer, zijkanten en routepunten; geeft terug welk stuk van de onderste vloer dicht is. */
export function maakBegaanbaar(
  plaats: Bouwplaats,
  helling: Helling,
  loop: Loop,
  { soort, trede, stroom = 0 }: { soort: 'trap' | 'roltrap'; trede: (weg: number) => Trede; stroom?: number },
): Punt[] {
  const { id, yBoven, yOnder, breed, sporen = [], vloerBoven, vloerOnder } = helling;
  const { lengte, naar, strook, omlaag } = meet(helling);
  const [nul, een] = [naar(0, 0), naar(0, 1)];
  const richting: Punt = [een[0] - nul[0], een[1] - nul[1]];
  const wegOp = (v: number, u: number) => (v - nul[0]) * richting[0] + (u - nul[1]) * richting[1];
  plaats.vloer({
    id,
    soort,
    laag: soort === 'trap' ? 'steen' : 'metaal',
    vlak: strook(-OVERLAP_M, lengte + OVERLAP_M, breed / 2 - 0.12),
    hoogte: (v, u) => hoogteOp(loop, wegOp(v, u)),
    trede: (v, u) => trede(wegOp(v, u)),
    ...(stroom && { stroom: [richting[0] * stroom, richting[1] * stroom] as const }),
  });
  for (const kant of [-1, 1]) {
    const [a, b] = [(kant * breed) / 2 - 0.06, (kant * breed) / 2 + 0.06];
    plaats.hindernis([naar(a, 0.1), naar(b, 0.1), naar(b, lengte - 0.1), naar(a, lengte - 0.1)], yOnder, yBoven + 1.05);
  }
  for (const [eind, weg, y, graden, vloer] of [
    ['boven', -0.9, yBoven, omlaag, vloerBoven],
    ['onder', lengte + 0.9, yOnder, omlaag + 180, vloerOnder],
  ] as const) {
    const [v, u] = naar(0, weg);
    plaats.plek({ id: `${id}-${eind}`, soort, eind, v, u, y, graden, sporen, vloer });
  }
  let dicht = lengte;
  while (dicht > 0 && hoogteOp(loop, dicht) - yOnder < STAHOOGTE_M) dicht -= 0.1;
  return strook(dicht, lengte, breed / 2 + 0.05);
}

/** Zo ver ligt de wand onder een trap terug: in hetzelfde vlak als de schuine rand flikkeren die twee door elkaar. */
const INGESPRONGEN_M = 0.03;

/** Sluit de lage ruimte onder een trap af met een wand. */
export function kast(plaats: Bouwplaats, helling: Helling, loop: Loop, stijl: Verf) {
  const { lengte, matrix } = meet(helling);
  let dicht = lengte;
  while (dicht > 0 && hoogteOp(loop, dicht) - helling.yOnder < STAHOOGTE_M) dicht -= 0.1;
  const { breed, yOnder } = helling;
  const opzij = breed / 2 - INGESPRONGEN_M;
  const vormen: Vorm[] = [doos([2 * opzij, hoogteOp(loop, dicht) - yOnder - 0.2, 0.06], [0, yOnder, dicht], stijl)];
  // Zo klein dat de bovenkant van elk stuk achter de schuine rand verdwijnt.
  const stappen = 16;
  for (let i = 0; i < stappen; i++) {
    const [w0, w1] = [dicht + ((lengte - dicht) * i) / stappen, dicht + ((lengte - dicht) * (i + 1)) / stappen];
    const hoog = hoogteOp(loop, w1) - yOnder - 0.05;
    if (hoog > 0.05) for (const x of [-1, 1]) vormen.push(doos([0.05, hoog, w1 - w0], [x * opzij, yOnder, (w0 + w1) / 2], stijl));
  }
  zetNeer(plaats, matrix, vormen);
}
