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
  ring.forEach(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length]!;
    const [dx, dz] = [bx - ax, bz - az];
    const lengte = Math.hypot(dx, dz);
    if (lengte < 0.3) return;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lengte ** 2));
    const plek: Punt = [ax + t * dx, az + t * dz];
    const afstand = Math.hypot(plek[0] - x, plek[1] - z);
    if (afstand < (beste?.afstand ?? tot)) beste = { langs: [dx / lengte, dz / lengte], plek, afstand };
  });
  return beste;
}
