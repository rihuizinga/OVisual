import { kortsteDraai } from '@/lib/rekenen/getal';
import type { maakPadzoeker } from '../../spoor/spoorpad';
import type { Plaats } from '../../wereld/typen';
import type { Fietsbeeld } from '../rijden/fietser';
import type { Rijdbaar } from '../typen';

const RECHTS_M = 0.65;

type Padzoeker = ReturnType<typeof maakPadzoeker>;
const hoekVerschil = (naar: number, van: number) => kortsteDraai(naar - van);

/** Stuurt naar een punt verderop, een stukje rechts van het midden. */
export function stuurNaar(ik: Fietsbeeld, padplek: Padzoeker, langs: number, rijdbaar: Rijdbaar): { opzij: number; bocht: number } {
  const doel = padplek(langs + 1.6 + ik.snelheid * 0.7);
  const rechts = { x: doel.x - doel.dz * RECHTS_M, y: ik.y, z: doel.z + doel.dx * RECHTS_M };
  const [naast, midden] = [rijdbaar(rechts)?.soort, rijdbaar({ ...rechts, x: doel.x, z: doel.z })?.soort];
  // Rechts houden, maar niet de stoep op.
  const naar = naast && (naast !== 'voetgebied' || midden === naast) ? rechts : doel;
  const verschil = hoekVerschil(Math.atan2(naar.x - ik.x, ik.z - naar.z), ik.hoek);
  const verder = padplek(langs + 7);
  const bocht = Math.abs(hoekVerschil(Math.atan2(verder.dx, -verder.dz), ik.hoek));
  return { opzij: Math.max(-1, Math.min(1, verschil * 1.8)), bocht };
}

/** Hoe ver je op de route bent; zoekt alleen vlak voor en achter je, want een route kan zichzelf kruisen. */
export function plekOpRoute(padplek: Padzoeker, { x, z }: Plaats, vanaf_: number, lengte: number): number {
  let [beste, kortst] = [vanaf_, Infinity];
  for (let langs = Math.max(0, vanaf_ - 2); langs <= Math.min(lengte, vanaf_ + 5); langs += 0.25) {
    const punt = padplek(langs);
    const ver = Math.hypot(punt.x - x, punt.z - z);
    if (ver < kortst) [beste, kortst] = [langs, ver];
  }
  return beste;
}
