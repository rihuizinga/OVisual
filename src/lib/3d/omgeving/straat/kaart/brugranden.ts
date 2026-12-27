import type { Punt } from '../../../spoor/spoorpad';
import { hoogteVan, type Gronddeel } from '../typen';
import type { Zoeker } from './zoekGrond';

/** Zijkant van een brug, van oever tot oever. Het water ligt rechts als je van `a` naar `b` kijkt. */
export interface Brugrand {
  a: Punt;
  b: Punt;
  /** Hoogte van het water eronder. */
  water: number;
}

const STAP_M = 0.4;
/** Zo ver naast de brug kijken we of daar water is. */
const NAAST_M = 0.5;
/** Kortere stukjes zijn hoeken van het brugdek. */
const KORTST_M = 2.5;

/** Het langste stuk van deze zijde waar naast de brug water ligt, en geen ander stuk brug. */
function boven([ax, az]: Punt, [bx, bz]: Punt, zoek: Zoeker): Brugrand | null {
  const lengte = Math.hypot(bx - ax, bz - az);
  if (lengte < KORTST_M) return null;
  const [rx, rz] = [(bx - ax) / lengte, (bz - az) / lengte];
  const naast = (s: number, kant: number) => zoek([ax + rx * s - rz * kant, az + rz * s + rx * kant]);
  for (const kant of [NAAST_M, -NAAST_M]) {
    let [van, tot, water]: [number | null, number, number] = [null, 0, 0];
    for (let s = STAP_M / 2; s < lengte; s += STAP_M) {
      const deel = naast(s, kant);
      if (deel?.peil !== 'water') continue;
      water = Math.min(water, hoogteVan(deel));
      van ??= s - STAP_M / 2;
      tot = Math.min(lengte, s + STAP_M / 2);
    }
    if (van === null || tot - van < KORTST_M) continue;
    const [p, q]: [Punt, Punt] = [[ax + rx * van, az + rz * van], [ax + rx * tot, az + rz * tot]];
    return kant > 0 ? { a: p, b: q, water } : { a: q, b: p, water };
  }
  return null;
}

/** Smaller dan dit blijft er tussen twee rijen fietsen te weinig over om langs te lopen. */
const RUIM_M = 3.5;

/** De kanten van bruggen waar een fiets tegen de leuning kan staan zonder de weg te versperren. */
export const ruimeBruggen = (randen: readonly Brugrand[]): Brugrand[] => randen.filter(({ a, b }) => {
  const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [rx, rz] = [(b[0] - a[0]) / lengte, (b[1] - a[1]) / lengte];
  return !randen.some((over) => {
    const midden: Punt = [(over.a[0] + over.b[0]) / 2 - a[0], (over.a[1] + over.b[1]) / 2 - a[1]];
    const [langs, dwars] = [midden[0] * rx + midden[1] * rz, midden[0] * rz - midden[1] * rx];
    // Het water ligt rechts; de overkant van dezelfde brug ligt dus links.
    return langs > 0 && langs < lengte && dwars > 0.5 && dwars < RUIM_M;
  });
});

/** Zoekt van elke brug over het water de open zijkanten. */
export function zoekBrugranden(delen: readonly Gronddeel[], zoek: Zoeker): Brugrand[] {
  return delen.filter(({ brug }) => brug).flatMap(({ ringen }) => {
    const ring = ringen[0] ?? [];
    return ring.flatMap((punt, i) => boven(punt, ring[(i + 1) % ring.length]!, zoek) ?? []);
  });
}
