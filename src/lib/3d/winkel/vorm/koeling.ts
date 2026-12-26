import type { Meubel, Vakplek } from '../indeling/typen';
import { DEUR_M } from '../indeling/meubels';
import { plankenVan } from '../indeling/vakken';
import { kleur, type Bouwer } from './bouwer';
import { prijskaart, wandbord } from './bordjes';
import type { Vel } from './vel';
import { draaiing } from '../indeling/stelsel';
import type { Werk as Stukwerk } from '../werk';

export interface Werk {
  /** Alles wat licht krijgt van de lampen. */
  bouw: Bouwer;
  /** Alles wat zelf licht geeft. */
  gloed: Bouwer;
  vel: Vel;
  /** Huiskleur van de winkel. */
  tint: string;
}

const [FRAME, BINNEN, PLANK] = [kleur('#26292d'), kleur('#dfe9ef', 0.92), kleur('#dfe8ee', 0.98)];
const LED = kleur('#eaf6ff', 0.84);
const BORDEN: Record<string, string> = { vers: 'Vers en koud', drinken: 'Drinken' };

/** Kaartjes op de rand van de plank, voor elk soort meubel gelijk. */
export function* hangPrijzen({ bouw, vel }: Werk, vakken: readonly Vakplek[]): Stukwerk<void> {
  for (const { kaartje: [x, y, z], hoek, product, voor, koel } of vakken) {
    yield;
    bouw.zet(x, y, z, draaiing(hoek));
    const half = Math.min(0.055, voor.length > 1 ? 0.055 : 0.045);
    const wit = koel ? 1.25 : 1.05;
    bouw.vlak([[-half, -0.016, 0], [half, -0.016, 0], [half, 0.016, 0], [-half, 0.016, 0]], [wit, wit, wit], prijskaart(vel, product));
  }
}

/** Koelwand: donkere kast met wit verlichte binnenkant, planken en een lichtlijn langs elke deur. */
export function bouwKoeling({ bouw, gloed, vel, tint }: Werk, meubel: Meubel) {
  const { breed, diep, hoog, x, z, hoek, inhoud = [] } = meubel;
  const half = breed / 2;
  for (const een of [bouw, gloed]) een.zet(x, 0, z, draaiing(hoek));
  bouw.doos({ op: [0, 0, diep / 2], maat: [breed, 0.18, diep - 0.02], kleur: FRAME, zonder: ['onder', 'achter'] });
  bouw.doos({ op: [0, 2.03, diep / 2], maat: [breed, hoog - 2.03, diep - 0.02], kleur: FRAME, zonder: ['achter'] });
  for (const kant of [-1, 1]) bouw.doos({ op: [kant * (half - 0.015), 0.18, diep / 2], maat: [0.03, 1.85, diep - 0.02], kleur: FRAME });
  for (const kant of [-1, 1]) {
    const op = [kant * (half - 0.032), 0.18, diep / 2 - 0.03] as const;
    bouw.doos({ op, maat: [0.004, 1.85, diep - 0.12], kleur: kleur('#dde7ed', 1.05), zonder: ['onder', 'boven', 'achter'] });
  }
  // Binnenkant: bovenin het lichtst.
  const [onder, boven] = [kleur('#c3d0d9', 0.68), BINNEN];
  bouw.paneel([-half + 0.03, half - 0.03], [0.18, 2.03], 0.03, [onder, onder, boven, boven]);
  const { hoogtes } = plankenVan(meubel)!;
  for (const y of hoogtes) {
    const zonder = ['achter', 'links', 'rechts'] as const;
    bouw.doos({ op: [0, y - 0.014, diep / 2 - 0.05], maat: [breed - 0.06, 0.012, diep - 0.17], kleur: PLANK, zonder });
    bouw.doos({ op: [0, y - 0.036, diep - 0.125], maat: [breed - 0.06, 0.03, 0.01], kleur: kleur('#f6f9fb', 1.0), zonder });
  }
  const deuren = Math.round(breed / DEUR_M);
  for (let i = 1; i < deuren; i++) {
    const op = [-half + i * DEUR_M, 0.18, diep - 0.05] as const;
    bouw.doos({ op, maat: [0.022, 1.85, 0.06], kleur: FRAME, zonder: ['onder', 'boven', 'achter'] });
  }
  for (let i = 0; i < deuren; i++) {
    const midden = -half + (i + 0.5) * DEUR_M;
    for (const kant of [-1, 1]) {
      const lx = midden + kant * (DEUR_M / 2 - 0.022);
      gloed.doos({ op: [lx, 0.24, diep - 0.09], maat: [0.012, 1.74, 0.012], kleur: LED, zonder: ['onder', 'boven'] });
    }
  }
  gloed.doos({ op: [0, 2.015, diep - 0.14], maat: [breed - 0.08, 0.014, 0.05], kleur: LED, zonder: ['boven', 'achter'] });
  const tekst = BORDEN[inhoud[0] ?? ''] ?? 'Koel';
  const lang = Math.min(breed - 0.1, 2.05);
  gloed.paneel([-half, half], [hoog, hoog + 0.36], diep - 0.02, kleur(tint, 0.85));
  const bx = -half + 0.05;
  const by = hoog + 0.18 - (lang * 88) / 1024;
  const bh = (lang * 88) / 512;
  gloed.paneel([bx, bx + lang], [by, by + bh], diep - 0.012, kleur('#ffffff', 0.85), wandbord(vel, tekst, tint));
  bouw.doos({ op: [0, hoog, (diep - 0.03) / 2], maat: [breed, 0.36, diep - 0.03], kleur: FRAME, zonder: ['voor', 'achter', 'onder'] });
}
