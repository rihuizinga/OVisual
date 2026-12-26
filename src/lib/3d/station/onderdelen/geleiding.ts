import type { Punt } from '../../spoor/spoorpad';
import type { Bouwplaats } from '../basis/bouwplaats';

/** Een geleidelijn is twee tegels van 30 centimeter breed. */
const HALF_M = 0.3;
/** Net op de vloer, zodat je hem voelt maar er niet over struikelt. */
const DIKTE_M = 0.005;

type Vlak = readonly [Punt, Punt, Punt, Punt];

/** Noppentegels op een vlak van vier hoeken: hier stopt, draait of splitst de lijn, of begint een trap. */
export function legNoppen(plaats: Bouwplaats, y: number, hoeken: Vlak) {
  const [[ov, ou], [av, au]] = hoeken;
  const lengte = Math.hypot(av - ov, au - ou);
  const [lv, lu] = [(av - ov) / lengte, (au - ou) / lengte];
  const uv = ([v, u]: Punt): Punt => [(v - ov) * lv + (u - ou) * lu, (v - ov) * lu - (u - ou) * lv];
  const plek = ([v, u]: Punt) => [v, y + DIKTE_M, u] as const;
  const [a, b, c, d] = hoeken;
  plaats.vlak('noppen').vierhoek([plek(a), plek(b), plek(c), plek(d)], [uv(a), uv(b), uv(c), uv(d)]);
}

/** Ribbeltegels langs een lijn, met een vak noppen op elk punt. De ribbels wijzen de looprichting. */
export function legGeleidelijn(plaats: Bouwplaats, y: number, lijn: readonly Punt[]) {
  for (const [v, u] of lijn) {
    legNoppen(plaats, y, [
      [v - HALF_M, u - HALF_M],
      [v + HALF_M, u - HALF_M],
      [v + HALF_M, u + HALF_M],
      [v - HALF_M, u + HALF_M],
    ]);
  }
  for (let i = 1; i < lijn.length; i++) {
    const [[av, au], [bv, bu]] = [lijn[i - 1]!, lijn[i]!];
    const heel = Math.hypot(bv - av, bu - au);
    if (heel <= HALF_M * 2) continue;
    const [lv, lu] = [(bv - av) / heel, (bu - au) / heel];
    const op = (weg: number, opzij: number) => [av + lv * weg - lu * opzij, y + DIKTE_M, au + lu * weg + lv * opzij] as const;
    const [van, tot] = [HALF_M, heel - HALF_M];
    plaats.vlak('geleide').vierhoek(
      [op(van, -HALF_M), op(van, HALF_M), op(tot, HALF_M), op(tot, -HALF_M)],
      [
        [-HALF_M, van],
        [HALF_M, van],
        [HALF_M, tot],
        [-HALF_M, tot],
      ],
    );
  }
}
