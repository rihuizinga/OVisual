import type { Punt } from '../../spoor/spoorpad';

/**
 * Eigen assenstelsel van een station: `dwars` (v) staat haaks op de sporen, `langs` (u) loopt met de sporen mee.
 * Alles wordt hierin recht gebouwd; de groep draait daarna als geheel op zijn plek.
 */
export interface Stelsel {
  oorsprong: Punt;
  /** Draaiing van de groep om de hoogteas. */
  draai: number;
  naarWereld: (dwars: number, langs: number) => Punt;
  naarLokaal: (punt: Punt) => Punt;
  /** Kijkrichting in de wereld bij een richting in het stelsel; beide in radialen, 0 is tegen `langs` in. */
  hoek: (lokaal: number) => number;
}

export function maakStelsel(oorsprong: Punt, richting: Punt): Stelsel {
  const lengte = Math.hypot(richting[0], richting[1]) || 1;
  const [sin, cos] = [richting[0] / lengte, richting[1] / lengte];
  const draai = Math.atan2(sin, cos);
  return {
    oorsprong,
    draai,
    naarWereld: (v, u) => [oorsprong[0] + v * cos + u * sin, oorsprong[1] - v * sin + u * cos],
    naarLokaal: ([x, z]) => {
      const [dx, dz] = [x - oorsprong[0], z - oorsprong[1]];
      return [dx * cos - dz * sin, dx * sin + dz * cos];
    },
    hoek: (lokaal) => lokaal - draai,
  };
}

/** Dwarsmaat van een lijn op een plek langs het spoor; buiten de lijn loopt hij recht door. */
export function dwarsBij(lijn: readonly Punt[], langs: number): number {
  const oplopend = lijn[0]![1] <= lijn.at(-1)![1] ? lijn : [...lijn].reverse();
  let i = oplopend.findIndex(([, u]) => u >= langs);
  if (i < 0) i = oplopend.length - 1;
  const [a, b] = [oplopend[Math.max(0, i - 1)]!, oplopend[Math.max(1, i)]!];
  const stuk = b[1] - a[1];
  return Math.abs(stuk) < 1e-6 ? a[0] : a[0] + ((b[0] - a[0]) * (langs - a[1])) / stuk;
}

/** Links- en rechterrand van een vlak op een plek langs het spoor, of null als het vlak daar niet ligt. */
export function doorsnede(vlak: readonly Punt[], langs: number): [number, number] | null {
  const kruisingen: number[] = [];
  vlak.forEach((a, i) => {
    const b = vlak[(i + 1) % vlak.length]!;
    if (a[1] > langs === b[1] > langs) return;
    kruisingen.push(a[0] + ((b[0] - a[0]) * (langs - a[1])) / (b[1] - a[1]));
  });
  if (kruisingen.length < 2) return null;
  return [Math.min(...kruisingen), Math.max(...kruisingen)];
}

export const rechthoek = (v0: number, u0: number, v1: number, u1: number): Punt[] => [
  [v0, u0],
  [v1, u0],
  [v1, u1],
  [v0, u1],
];

/** Gelijke stappen van begin tot en met eind, hoogstens `stap` uit elkaar. */
export function reeks(van: number, tot: number, stap: number): number[] {
  const aantal = Math.max(1, Math.ceil((tot - van) / stap));
  return Array.from({ length: aantal + 1 }, (_, i) => van + ((tot - van) * i) / aantal);
}
