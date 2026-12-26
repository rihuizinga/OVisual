import type { Stationstrap } from '../../navigatie';
import type { Punt } from '../../spoor/spoorpad';
import type { Trede, Vloer } from '../../wereld/typen';
import type { Bouwplaats } from '../basis/bouwplaats';
import type { Stelsel } from '../basis/stelsel';
import { hoogteOp, meet, OVERLAP_M, zetNeer, type Loop } from '../verticaal/helling';
import { glasOpzij, trapVormen } from '../verticaal/trap';
import { traptrede } from '../verticaal/trede';

/** Een trap van de kaart, van boven naar beneden, in het stelsel van het station. */
export interface Kaarttrap {
  id: string;
  punten: Punt[];
  loop: Loop;
  breed: number;
  /** Staat niet op de kaart, maar op een plek waar een brug of tunnel het perron kruist. */
  geschat?: boolean;
}

const KORT_M = 0.05;

export function naarKaarttrap({ lijn, breedte }: Stationstrap, id: string, stelsel: Stelsel, geschat = false): Kaarttrap {
  const [punten, loop]: [Punt[], [number, number][]] = [[], []];
  for (const [x, y, z] of lijn.toReversed()) {
    const punt = stelsel.naarLokaal([x, z]);
    const vorige = punten.at(-1);
    const stap = vorige ? Math.hypot(punt[0] - vorige[0], punt[1] - vorige[1]) : 0;
    if (vorige && stap < KORT_M) continue;
    punten.push(punt);
    loop.push([(loop.at(-1)?.[0] ?? 0) + stap, y]);
  }
  return { id, punten, loop, breed: breedte, ...(geschat && { geschat }) };
}

/** Meters vanaf de bovenrand, gemeten langs de knikken van de trap. */
export function wegLangs({ punten, loop }: Kaarttrap, [v, u]: Punt): number {
  let [beste, weg] = [Infinity, 0];
  punten.slice(1).forEach((b, i) => {
    const a = punten[i]!;
    const [dv, du] = [b[0] - a[0], b[1] - a[1]];
    const t = Math.max(0, Math.min(1, ((v - a[0]) * dv + (u - a[1]) * du) / (dv * dv + du * du)));
    const ver = Math.hypot(a[0] + dv * t - v, a[1] + du * t - u);
    if (ver >= beste) return;
    [beste, weg] = [ver, loop[i]![0] + (loop[i + 1]![0] - loop[i]![0]) * t];
  });
  return weg;
}

/** Loopvloer van een geschatte trap; die van de kaart hebben al een vloer. */
export function trapvloer({ id, punten, loop, breed }: Kaarttrap, { naarWereld, naarLokaal }: Stelsel): Vloer {
  const { lengte, strook } = meet({ boven: punten[0]!, onder: punten.at(-1)!, breed });
  const trap = { id, punten, loop, breed };
  return {
    id: `${id}:0`, soort: 'trap',
    vlak: strook(-OVERLAP_M, lengte + OVERLAP_M).map(([v, u]) => naarWereld(v, u)),
    hoogte: (x, z) => hoogteOp(loop, wegLangs(trap, naarLokaal([x, z]))),
  };
}

/** Geeft de vloeren van een trap echte treden, zodat voeten erop landen. */
export function metTreden(vloer: Vloer, trap: Kaarttrap, { naarLokaal }: Stelsel): Vloer {
  // Sommige trappen op de kaart hebben aan beide kanten dezelfde verdieping; daar is geen trede te berekenen.
  if (trap.loop.every(([, y]) => y === trap.loop[0]![1])) return { ...vloer, laag: 'steen' };
  return { ...vloer, laag: 'steen', trede: (x, z): Trede => traptrede(trap.loop, wegLangs(trap, naarLokaal([x, z]))) };
}

/** Het stuk van een trap dat dieper dan `diep` onder een vloer ligt, met de opening die daarvoor nodig is. */
export function stukOnder(trap: Kaarttrap, vloerY: number, diep = 0.12): Punt[] {
  const lengte = trap.loop.at(-1)![0];
  const wegen = Array.from({ length: 61 }, (_, i) => (i / 60) * lengte).filter((weg) => hoogteOp(trap.loop, weg) < vloerY - diep);
  if (wegen.length < 2 || hoogteOp(trap.loop, 0) < vloerY - 0.5) return [];
  const half = trap.breed / 2;
  return wegen.flatMap((weg): Punt[] => {
    const i = Math.max(1, trap.loop.findIndex(([w]) => w >= weg));
    const [a, b, w0, w1] = [trap.punten[i - 1]!, trap.punten[i]!, trap.loop[i - 1]![0], trap.loop[i]![0]];
    const [t, ver] = [(weg - w0) / (w1 - w0), Math.hypot(b[0] - a[0], b[1] - a[1])];
    const [nv, nu] = [(-(b[1] - a[1]) / ver) * half, ((b[0] - a[0]) / ver) * half];
    const [v, u] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    return [[v + nv, u + nu], [v - nv, u - nu]];
  });
}

/** Tekent elke rechte stuk van een trap met treden, leuningen en glas opzij. */
export function tekenTrap(plaats: Bouwplaats, { punten, loop, breed }: Kaarttrap) {
  punten.slice(1).forEach((onder, i) => {
    const [boven, w0] = [punten[i]!, loop[i]![0]];
    const stuk: Loop = [[0, loop[i]![1]], [loop[i + 1]![0] - w0, loop[i + 1]![1]]];
    const { matrix, naar } = meet({ boven, onder, breed });
    zetNeer(plaats, matrix, trapVormen(stuk, breed));
    glasOpzij(plaats, stuk, breed / 2, naar);
  });
}
