import type { Punt } from '../../spoor/spoorpad';

export interface NaasteRand {
  /** Richting van de rand, met lengte één. */
  langs: Punt;
  /** Dichtstbijzijnde punt op de rand. */
  plek: Punt;
  afstand: number;
}

/** De zijde van een ring die het dichtst bij een plek ligt, als die binnen `tot` meter is. Heel korte zijden tellen niet. */
export function naasteRand([x, z]: Punt, ring: readonly Punt[], tot: number): NaasteRand | null {
  let beste: NaasteRand | null = null;
  for (let i = 0; i < ring.length; i++) {
    const [[ax, az], [bx, bz]] = [ring[i]!, ring[i + 1] ?? ring[0]!];
    // Een vaart heeft duizenden zijden; verreweg de meeste liggen hier zeker te ver vandaan.
    const grens = beste?.afstand ?? tot;
    if (Math.min(ax, bx) - x > grens || x - Math.max(ax, bx) > grens) continue;
    if (Math.min(az, bz) - z > grens || z - Math.max(az, bz) > grens) continue;
    const [dx, dz] = [bx - ax, bz - az];
    const lengte = Math.hypot(dx, dz);
    if (lengte < 0.3) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lengte ** 2));
    const plek: Punt = [ax + t * dx, az + t * dz];
    const afstand = Math.hypot(plek[0] - x, plek[1] - z);
    if (afstand < grens) beste = { langs: [dx / lengte, dz / lengte], plek, afstand };
  }
  return beste;
}
