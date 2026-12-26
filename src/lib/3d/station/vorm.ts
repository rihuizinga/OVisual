import type { Punt } from '../spoor/spoorpad';

/** Stroken langs de lange randen, op vaste afstand van de rand. */
export function binnenkant(vlak: Punt[], van: number, tot: number): [Punt, Punt, Punt, Punt][] {
  const midden = vlak[0]!;
  let opp = 0;
  vlak.forEach((a, i) => {
    const b = vlak[(i + 1) % vlak.length]!;
    opp += (a[0] - midden[0]) * (b[1] - midden[1]) - (b[0] - midden[0]) * (a[1] - midden[1]);
  });
  const kant = opp > 0 ? 1 : -1;
  return vlak.flatMap((a, i): [Punt, Punt, Punt, Punt][] => {
    const b = vlak[(i + 1) % vlak.length]!;
    const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // Korte stukken zijn kopse kanten; daar loopt geen veiligheidsstreep.
    if (lengte < 12) return [];
    const [nx, nz] = [(-(b[1] - a[1]) / lengte) * kant, ((b[0] - a[0]) / lengte) * kant];
    const opzij = ([x, z]: Punt, afstand: number): Punt => [x + nx * afstand, z + nz * afstand];
    return [[opzij(a, van), opzij(b, van), opzij(b, tot), opzij(a, tot)]];
  });
}

/** Middellijn van een langgerekt vlak. */
export function lengteas(vlak: readonly Punt[]): { midden: Punt; richting: Punt; half: number } {
  const midden: Punt = [vlak.reduce((s, p) => s + p[0], 0) / vlak.length, vlak.reduce((s, p) => s + p[1], 0) / vlak.length];
  let [xx, zz, xz] = [0, 0, 0];
  for (const [x, z] of vlak) {
    xx += (x - midden[0]) ** 2;
    zz += (z - midden[1]) ** 2;
    xz += (x - midden[0]) * (z - midden[1]);
  }
  const hoek = Math.atan2(2 * xz, xx - zz) / 2;
  const richting: Punt = [Math.cos(hoek), Math.sin(hoek)];
  const half = Math.max(...vlak.map(([x, z]) => Math.abs((x - midden[0]) * richting[0] + (z - midden[1]) * richting[1])));
  return { midden, richting, half };
}
