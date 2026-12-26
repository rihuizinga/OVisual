import type { Punt } from '../../spoor/spoorpad';
import type { Bouwplaats } from '../basis/bouwplaats';
import { opLijn } from '../basis/lijnwerk';
import { doos, stang } from '../basis/vormen';
import { STAAL } from './verven';

/** Glazen hek met een houten handregel. Slaat stukken over waar een trap begint. */
export function balustrade(plaats: Bouwplaats, lijn: readonly Punt[], y: number, hindernis = true) {
  const glas = plaats.vlak('glas');
  glas.wand(lijn, y + 0.04, y + 1.02, { onder: 1 });
  for (let i = 1; i < lijn.length; i++) {
    const [a, b] = [lijn[i - 1]!, lijn[i]!];
    const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (lengte < 0.2) continue;
    plaats.lak(stang([a[0], y + 1.06, a[1]], [b[0], y + 1.06, b[1]], 0.03, { kleur: '#a87444', ruw: 0.45 }, 8));
    const [nv, nu] = [(-(b[1] - a[1]) / lengte) * 0.06, ((b[0] - a[0]) / lengte) * 0.06];
    if (hindernis)
      plaats.hindernis(
        [
          [a[0] - nv, a[1] - nu],
          [b[0] - nv, b[1] - nu],
          [b[0] + nv, b[1] + nu],
          [a[0] + nv, a[1] + nu],
        ],
        y,
        y + 1.1,
      );
  }
  for (const { v, u } of opLijn(lijn, 1.5)) plaats.lak(doos([0.05, 1.05, 0.05], [v, y, u], STAAL));
}
