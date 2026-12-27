import { draaiing } from '../../indeling/stelsel';
import type { Meubel } from '../../indeling/typen';
import { plankenVan } from '../../indeling/vakken';
import { kleur } from '../bouwer';
import type { Werk } from '../koeling';

const [FRAME, PLANK, RAIL] = [kleur('#1f2225'), kleur('#efece4', 1.02), kleur('#f8f6f0', 1.05)];
const [WARM, ZACHT] = [kleur('#ffe3b0', 1.35), kleur('#ffe9c6', 1.1)];
/** Dikte van de zijkanten, en waar de bak onderin en de kap bovenin beginnen. */
const [ZIJ_M, BAK_Y, KAP_M] = [0.04, 0.14, 0.13];

/** Open koelwand zonder deuren: zes planken in warm licht, met een donkere kast eromheen. */
export function bouwKoelwand({ bouw, gloed }: Werk, meubel: Meubel) {
  const { breed, diep, hoog, x, z, hoek } = meubel;
  const half = breed / 2;
  const kap = hoog - KAP_M;
  for (const een of [bouw, gloed]) een.zet(x, 0, z, draaiing(hoek));
  bouw.doos({ op: [0, 0, diep / 2], maat: [breed, BAK_Y, diep], kleur: FRAME, zonder: ['onder'] });
  bouw.doos({ op: [0, kap, diep / 2], maat: [breed, KAP_M, diep], kleur: FRAME });
  bouw.doos({ op: [0, BAK_Y, 0.02], maat: [breed, kap - BAK_Y, 0.04], kleur: FRAME, zonder: ['voor', 'onder', 'boven'] });
  for (const kant of [-1, 1]) {
    const op = [kant * (half - ZIJ_M / 2), BAK_Y, diep / 2] as const;
    bouw.doos({ op, maat: [ZIJ_M, kap - BAK_Y, diep], kleur: FRAME, zonder: ['onder', 'boven'] });
  }
  const { hoogtes } = plankenVan(meubel)!;
  const binnen = breed - ZIJ_M * 2;
  hoogtes.forEach((y, i) => {
    // Onder elke plank zit een lampje, dus bovenin een vak is het het lichtst.
    const [licht, donker] = [kleur('#fff3dc', 1), kleur('#e2d3b8', 0.72)];
    bouw.paneel([-binnen / 2, binnen / 2], [y, hoogtes[i + 1] ?? kap], 0.044, [donker, donker, licht, licht]);
    const zonder = ['achter', 'links', 'rechts'] as const;
    const voor = diep - 0.1;
    bouw.doos({ op: [0, y - 0.014, voor / 2 + 0.02], maat: [binnen, 0.012, voor - 0.04], kleur: PLANK, zonder });
    bouw.doos({ op: [0, y - 0.044, voor + 0.012], maat: [binnen, 0.042, 0.012], kleur: RAIL, zonder });
    if (i === 0) return;
    gloed.doos({ op: [0, y - 0.024, voor - 0.03], maat: [binnen - 0.04, 0.008, 0.02], kleur: ZACHT, zonder: ['boven', 'achter'] });
  });
  gloed.doos({ op: [0, kap - 0.016, diep - 0.1], maat: [binnen - 0.04, 0.014, 0.05], kleur: WARM, zonder: ['boven', 'achter'] });
}
