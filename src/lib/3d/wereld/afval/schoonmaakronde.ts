import type { Afval } from './afval';
import type { Plaats } from '../typen';

export type Klus =
  | { soort: 'oprapen'; stukje: number; plek: Plaats }
  | { soort: 'weggooien'; bak: string; plek: Plaats }
  | { soort: 'legen'; bak: string; plek: Plaats }
  | { soort: 'dweilen'; plek: Plaats };

const BIJNA_VOL = 0.6;
const ZOEK_M = 90;

/** Wat een schoonmaker nu het beste kan doen: wat in de hand is wegbrengen, dan volle bakken, dan zwerfafval, dan de vloer. */
export function volgendeKlus(wie: string, ik: Plaats, afval: Afval, vloerplekken: readonly Plaats[], beurt: number): Klus | null {
  const vast = afval.inHand(wie);
  const bak = vast && afval.besteBak(vast.soort, ik);
  if (bak) return { soort: 'weggooien', bak: bak.id, plek: bak.plek };
  const vol = afval.volste();
  if (vol && afval.vulling(vol.id) >= BIJNA_VOL) return { soort: 'legen', bak: vol.id, plek: vol.plek };
  const stukje = vast ? null : afval.dichtbij(ik, ZOEK_M);
  if (stukje) return { soort: 'oprapen', stukje: stukje.id, plek: stukje.plek };
  const plek = vloerplekken[beurt % Math.max(1, vloerplekken.length)];
  return plek ? { soort: 'dweilen', plek } : null;
}
