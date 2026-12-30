import type { Punt } from '../../../spoor/spoorpad';

/** Waar een lamp de grond verlicht, en hoe ver zijn licht reikt. */
export interface Lichtplek {
  x: number;
  z: number;
  straal: number;
}

/** Zoals een lamp op vijf meter hoogte: vol eronder, snel minder ernaast. `r` is 0 onder de lamp en 1 aan de rand. */
export const lichtOp = (r: number) => Math.max(0, 1 - r) / (1 + 5 * r * r) ** 1.5;

/**
 * Licht vermenigvuldigt de grond, dus een paar lampen bij elkaar zouden hem honderden keren lichter maken. Elke lamp krijgt daarom een
 * aandeel: samen maken ze de grond onder een lamp net zo licht als één lamp alleen. Een lamp zonder buren houdt 1.
 */
export function deelLicht(lampen: readonly Lichtplek[], felheid: number): number[] {
  const sterkte = ({ x, z, straal }: Lichtplek, ander: Lichtplek) => {
    // De meeste lampen staan ver uit elkaar; dan hoeft het dure rekenwerk niet.
    if (Math.abs(ander.x - x) >= straal || Math.abs(ander.z - z) >= straal) return 0;
    return Math.log1p(felheid * lichtOp(Math.hypot(ander.x - x, ander.z - z) / straal)) / Math.log1p(felheid);
  };
  return lampen.map((lamp) => 1 / lampen.reduce((som, buur) => som + (buur === lamp ? 1 : sterkte(buur, lamp)), 0));
}

/** Binnen deze afstand van een lantaarn zie je het licht uit een raam niet meer; verderop komt het langzaam terug. */
const [WEG_M, HELEMAAL_M] = [6, 14];

/** Alleen de lampen die voor een van deze gevels verschil maken. */
export function bijGevels(gevels: readonly { a: Punt; b: Punt }[], lampen: readonly Punt[]): Punt[] {
  let [west, noord, oost, zuid] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { a, b } of gevels) {
    [west, oost] = [Math.min(west, a[0], b[0]), Math.max(oost, a[0], b[0])];
    [noord, zuid] = [Math.min(noord, a[1], b[1]), Math.max(zuid, a[1], b[1])];
  }
  return lampen.filter(([x, z]) =>
    x > west - HELEMAAL_M && x < oost + HELEMAAL_M && z > noord - HELEMAAL_M && z < zuid + HELEMAAL_M);
}

/** Hoeveel er van het raamlicht langs de gevel van a naar b overblijft: 0 vlak bij een lantaarn, 1 waar er geen staat. */
export function naastLamp([ax, az]: Punt, [bx, bz]: Punt, lampen: readonly Punt[]): number {
  const [dx, dz] = [bx - ax, bz - az];
  const lengte = dx * dx + dz * dz || 1;
  let dichtst = HELEMAAL_M;
  for (const [x, z] of lampen) {
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / lengte));
    dichtst = Math.min(dichtst, Math.hypot(ax + dx * t - x, az + dz * t - z));
  }
  return Math.max(0, (dichtst - WEG_M) / (HELEMAAL_M - WEG_M));
}
