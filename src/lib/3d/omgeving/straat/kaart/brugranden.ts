import type { Punt } from '../../../spoor/spoorpad';
import type { Gronddeel } from '../typen';
import type { Zoeker } from './zoekGrond';

/** Zijkant van een brug, van oever tot oever. Het water ligt rechts als je van `a` naar `b` kijkt. */
export interface Brugrand {
  a: Punt;
  b: Punt;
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
  const nat = (s: number, kant: number) => zoek([ax + rx * s - rz * kant, az + rz * s + rx * kant])?.peil === 'water';
  for (const kant of [NAAST_M, -NAAST_M]) {
    let [van, tot]: [number | null, number] = [null, 0];
    for (let s = STAP_M / 2; s < lengte; s += STAP_M) {
      if (!nat(s, kant)) continue;
      van ??= s - STAP_M / 2;
      tot = Math.min(lengte, s + STAP_M / 2);
    }
    if (van === null || tot - van < KORTST_M) continue;
    const [p, q]: [Punt, Punt] = [[ax + rx * van, az + rz * van], [ax + rx * tot, az + rz * tot]];
    return kant > 0 ? { a: p, b: q } : { a: q, b: p };
  }
  return null;
}

/** Zoekt van elke brug over het water de open zijkanten. */
export function zoekBrugranden(delen: readonly Gronddeel[], zoek: Zoeker): Brugrand[] {
  return delen.filter(({ brug }) => brug).flatMap(({ ringen }) => {
    const ring = ringen[0] ?? [];
    return ring.flatMap((punt, i) => boven(punt, ring[(i + 1) % ring.length]!, zoek) ?? []);
  });
}
