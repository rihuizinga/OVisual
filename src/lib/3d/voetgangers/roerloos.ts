import { klem } from '@/lib/rekenen/getal';
import { VERVAAG_SEC } from '../reizigers/rustig/vervagen';
import type { Reiziger } from '../reizigers/typen';

/** Zo lang beweegt iemand nog na, en zo lang duurt het tot iemand die net kwam (en zijn hond) stilzit. */
const [NA_S, NIEUW_S] = [1.5, 5];

/**
 * Bij weinig beweging vaagt iemand in, en staat of zit dan stil, ook zonder wiegen.
 * Alleen wie met jou bezig is of opzij gaat, beweegt even.
 */
export function maakRoerloos(aantal: number) {
  const beweegt = new Float32Array(aantal);
  const wie = new Float64Array(aantal).fill(-1);
  /** Hoeveel tijd er voor deze persoon voorbijgaat. */
  return (r: Reiziger, sec: number): number => {
    const { nr, aandacht, houding } = r;
    if (wie[nr] !== r.wie) [wie[nr], beweegt[nr]] = [r.wie, NIEUW_S];
    else if (aandacht || houding.snelheid > 0 || houding.gezicht) beweegt[nr] = NA_S;
    if (beweegt[nr]! <= 0) return 0;
    beweegt[nr]! -= sec;
    if ((houding.zichtbaar ?? 1) < 1) houding.zichtbaar = klem((NIEUW_S - beweegt[nr]!) / VERVAAG_SEC, 0, 1);
    return sec;
  };
}
