import { draaiing } from '../../indeling/stelsel';
import type { Meubel } from '../../indeling/typen';
import { hout } from '../bordjes';
import { kleur } from '../bouwer';
import type { Werk } from '../koeling';

const [DONKER, WIT, BRUIN] = [kleur('#24272b'), kleur('#ffffff'), kleur('#c9a27a')];
const [ZITTING_M, RUG_M] = [0.05, { onder: 0.5, boven: 0.95 }];

/** Houten bank langs de wand, met een rugleuning van latten. */
export function bouwBank({ bouw, vel }: Werk, { breed, diep, hoog, x, z, hoek }: Meubel) {
  bouw.zet(x, 0, z, draaiing(hoek));
  const nerf = hout(vel);
  const rondom = { boven: nerf, voor: nerf, links: nerf, rechts: nerf };
  bouw.doos({ op: [0, hoog - ZITTING_M, diep / 2], maat: [breed, ZITTING_M, diep], kleur: WIT, beeld: rondom });
  const onder: [number, number, number] = [breed - 0.04, hoog - ZITTING_M - 0.06, diep - 0.1];
  bouw.doos({ op: [0, 0.06, diep / 2 - 0.05], maat: onder, kleur: BRUIN, beeld: rondom });
  bouw.doos({ op: [0, 0, diep / 2 - 0.07], maat: [breed - 0.08, 0.06, diep - 0.14], kleur: DONKER, zonder: ['onder', 'boven'] });
  for (let y = RUG_M.onder; y < RUG_M.boven; y += 0.155) {
    bouw.doos({ op: [0, y, 0.045], maat: [breed, 0.135, 0.03], kleur: WIT, beeld: rondom, zonder: ['achter'] });
  }
}
