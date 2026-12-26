import type { Punt } from '../../spoor/spoorpad';
import { ligtIn } from '../../spoor/wereld';
import type { Stationswereld } from '../../station/typen';

/** Lager dan dit ligt het spoor in een tunnel; de huizen erboven staan niemand in de weg. */
const ONDERGRONDS_Y = -1;
/** Om de zoveel meter een punt op het spoor, tot zo ver voorbij de perrons. */
const [OM_M, VOORBIJ_M] = [6, 12];
const NAAST_SPOOR_M = 4;

/** Waar geen gebouw van de kaart mag staan, omdat er treinen rijden en mensen wachten. */
export interface Spoorvrij {
  punten: Punt[];
  perrons: Punt[][];
}

function puntenLangs(lijn: readonly Punt[]): Punt[] {
  return lijn.slice(1).flatMap(([x, z], i) => {
    const [vanX, vanZ] = lijn[i]!;
    const stukken = Math.max(1, Math.ceil(Math.hypot(x - vanX, z - vanZ) / OM_M));
    return Array.from({ length: stukken }, (_, k): Punt => [vanX + ((x - vanX) * k) / stukken, vanZ + ((z - vanZ) * k) / stukken]);
  });
}

/** Op de kaart loopt een hal onder het spoor soms als een blok door trein en perron heen. Dit zijn de plekken die vrij blijven. */
export function zoekSpoorvrij({ sporen, perrons }: Pick<Stationswereld, 'sporen' | 'perrons'>): Spoorvrij {
  const boven = perrons.filter(({ y }) => y > ONDERGRONDS_Y).map(({ vlak }) => [...vlak]);
  const [xs, zs] = [boven.flat().map(([x]) => x), boven.flat().map(([, z]) => z)];
  const uiterste = (rij: number[]) => [
    rij.reduce((a, b) => Math.min(a, b), Infinity) - VOORBIJ_M, rij.reduce((a, b) => Math.max(a, b), -Infinity) + VOORBIJ_M,
  ] as const;
  const [[x0, x1], [z0, z1]] = [uiterste(xs), uiterste(zs)];
  const punten = sporen.flatMap(puntenLangs).filter(([x, z]) => x > x0 && x < x1 && z > z0 && z < z1);
  return { punten, perrons: boven };
}

/** Sta je hier op een perron of het spoor boven de grond? */
export const opSpoorvrij = ({ punten, perrons }: Spoorvrij, x: number, z: number): boolean =>
  perrons.some((vlak) => ligtIn([x, z], vlak)) || punten.some(([a, b]) => Math.hypot(a - x, b - z) < NAAST_SPOOR_M);
