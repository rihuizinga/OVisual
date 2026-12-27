import { kleur } from '../bouwer';
import { KAST_M, type Kookplek } from './kast';

const [PLAAT, STAAL, KAAS, LAMP] = [kleur('#1d1e20'), kleur('#c3c8cb'), kleur('#f7c33c'), kleur('#ffb067', 1.5)];
const VLEES = [kleur('#6b3a20'), kleur('#7d4727'), kleur('#5a2f18')];
const FRIET = [kleur('#f2c14e'), kleur('#e5ad38'), kleur('#f8d673')];

/** Hete plaat met hamburgers op een rij, en rechts een mand friet onder een warme lamp. */
export function bouwBakplaat({ bouw, gloed, breed, vrij }: Kookplek) {
  const plaat = { x: -breed * 0.16, breed: breed * 0.6 };
  const y = KAST_M + 0.05;
  bouw.doos({ op: [plaat.x, KAST_M, 0.26], maat: [plaat.breed, 0.05, 0.36], kleur: PLAAT, zonder: ['onder'] });
  for (let i = 0; i < 8; i++) {
    const [x, z] = [plaat.x + ((i % 4) - 1.5) * 0.135, 0.18 + Math.floor(i / 4) * 0.15];
    bouw.buis([x, y, z], 0.052, 0.018, VLEES[i % 3]!, 10);
    if (i % 3 === 0) bouw.doos({ op: [x, y + 0.018, z], maat: [0.085, 0.006, 0.085], kleur: KAAS, zonder: ['onder'] });
  }
  const mand = breed * 0.31;
  bouw.doos({ op: [mand, KAST_M, 0.26], maat: [0.24, 0.09, 0.34], kleur: STAAL, zonder: ['onder'] });
  for (let i = 0; i < 26; i++) {
    const [dx, dz] = [((i * 0.37) % 1) - 0.5, ((i * 0.61) % 1) - 0.5];
    const op = [mand + dx * 0.19, KAST_M + 0.075, 0.26 + dz * 0.27] as const;
    const maat = i % 2 ? ([0.07, 0.035, 0.011] as const) : ([0.011, 0.05, 0.06] as const);
    bouw.doos({ op, maat, kleur: FRIET[i % 3]!, zonder: ['onder'] });
  }
  gloed.doos({ op: [0, KAST_M + vrij - 0.02, 0.28], maat: [breed - 0.14, 0.02, 0.14], kleur: LAMP, zonder: ['boven'] });
}
