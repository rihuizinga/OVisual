import type { Punt } from '../../spoor/spoorpad';

/** Vierkant rooster rond het midden van de wereld. */
export interface Raster {
  breed: number;
  straal: number;
  /** Meters per vakje. */
  cel: number;
  cellen: Uint8Array;
}

/** Kleurt elk vakje waarvan het midden binnen het vlak ligt; volgende randen zijn gaten. */
export function vulVlak({ breed, straal, cel, cellen }: Raster, randen: readonly (readonly Punt[])[], code: number) {
  const hoogtes = randen.flatMap((rand) => rand.map(([, z]) => z));
  const rijVan = Math.max(0, Math.floor((hoogtes.reduce((a, b) => Math.min(a, b), Infinity) + straal) / cel));
  const rijTot = Math.min(breed - 1, Math.ceil((hoogtes.reduce((a, b) => Math.max(a, b), -Infinity) + straal) / cel));
  for (let rij = rijVan; rij <= rijTot; rij++) {
    const z = (rij + 0.5) * cel - straal;
    const snijpunten: number[] = [];
    for (const rand of randen) {
      for (let i = 0, j = rand.length - 1; i < rand.length; j = i++) {
        const [[ax, az], [bx, bz]] = [rand[i]!, rand[j]!];
        if (az > z !== bz > z) snijpunten.push(((bx - ax) * (z - az)) / (bz - az) + ax);
      }
    }
    snijpunten.sort((a, b) => a - b);
    for (let i = 1; i < snijpunten.length; i += 2) {
      const van = Math.max(0, Math.ceil((snijpunten[i - 1]! + straal) / cel - 0.5));
      const tot = Math.min(breed - 1, Math.floor((snijpunten[i]! + straal) / cel - 0.5));
      if (tot >= van) cellen.fill(code, rij * breed + van, rij * breed + tot + 1);
    }
  }
}

/** Kleurt een strook van `ruim` meter aan beide kanten van een lijn. */
export function vulLijn(raster: Raster, lijn: readonly Punt[], ruim: number, code: number) {
  for (let i = 1; i < lijn.length; i++) {
    const [[ax, az], [bx, bz]] = [lijn[i - 1]!, lijn[i]!];
    const lengte = Math.hypot(bx - ax, bz - az);
    if (lengte === 0) continue;
    const [dx, dz] = [((bx - ax) / lengte) * ruim, ((bz - az) / lengte) * ruim];
    // Iets langer dan het stuk zelf, zodat er in een bocht geen kier blijft.
    vulVlak(raster, [[
      [ax - dx - dz, az - dz + dx], [bx + dx - dz, bz + dz + dx], [bx + dx + dz, bz + dz - dx], [ax - dx + dz, az - dz - dx],
    ]], code);
  }
}
