import { kleur } from '../bouwer';
import { KAST_M, type Kookplek } from './kast';

const [HOUT, STAAL, ZWART, RIJST, WIER] = [kleur('#c79a62'), kleur('#c3c8cb'), kleur('#24272b'), kleur('#fbf8ef'), kleur('#20301f')];
const VULLING = [kleur('#f28a5b'), kleur('#7dbb55'), kleur('#f6d04a')];
const LAMP = kleur('#fff1d6', 1.4);

/** Houten snijplank met rolletjes en een mes, en rechts een rijstkoker. */
export function bouwRijstplek({ bouw, gloed, breed, vrij }: Kookplek) {
  const [x, y] = [-breed * 0.16, KAST_M + 0.03];
  bouw.doos({ op: [x, KAST_M, 0.26], maat: [breed * 0.58, 0.03, 0.34], kleur: HOUT, zonder: ['onder'] });
  for (let i = 0; i < 12; i++) {
    const [rx, rz] = [x + ((i % 6) - 2.5) * 0.075, 0.2 + Math.floor(i / 6) * 0.075];
    bouw.buis([rx, y, rz], 0.03, 0.035, WIER, 10);
    bouw.buis([rx, y + 0.035, rz], 0.026, 0.002, RIJST, 10);
    bouw.buis([rx, y + 0.037, rz], 0.012, 0.002, VULLING[i % 3]!, 8);
  }
  bouw.doos({ op: [x - 0.05, y, 0.375], maat: [0.2, 0.004, 0.03], kleur: STAAL, zonder: ['onder'] });
  bouw.doos({ op: [x + 0.1, y, 0.375], maat: [0.1, 0.014, 0.022], kleur: ZWART, zonder: ['onder'] });
  const koker = breed * 0.32;
  bouw.buis([koker, KAST_M, 0.25], 0.13, 0.2, STAAL, 18);
  bouw.buis([koker, KAST_M + 0.2, 0.25], 0.135, 0.02, ZWART, 18);
  bouw.buis([koker, KAST_M + 0.22, 0.25], 0.022, 0.025, ZWART, 8);
  gloed.doos({ op: [0, KAST_M + vrij - 0.02, 0.28], maat: [breed - 0.14, 0.02, 0.1], kleur: LAMP, zonder: ['boven'] });
}
