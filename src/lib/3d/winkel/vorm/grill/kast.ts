import { draaiing } from '../../indeling/stelsel';
import type { Meubel } from '../../indeling/typen';
import type { Toestel } from '../../indeling/zaken';
import { eigenHout } from '../bordjes';
import { kleur, type Bouwer } from '../bouwer';
import type { Werk } from '../koeling';
import { bouwBakplaat } from './bakplaat';
import { bouwFornuis } from './fornuis';
import { bouwRijstplek } from './rijstplek';
import { bouwSpitplaten } from './spit';

const [STAAL, WIT] = [kleur('#b4babe'), kleur('#ffffff')];
export const [KAST_M, WAND_M, KAP_M] = [0.88, 0.05, 0.1];

export interface Kookplek {
  bouw: Bouwer;
  gloed: Bouwer;
  /** Vrije breedte en hoogte boven het blad. */
  breed: number;
  vrij: number;
}
const TOESTEL: Record<Toestel, (plek: Kookplek) => void> = {
  spit: bouwSpitplaten, bakplaat: bouwBakplaat, rijst: bouwRijstplek, fornuis: bouwFornuis,
};

/** Kookplek achter de toonbank: een kast met een stalen wand en een kap erboven, en daarop wat bij de zaak past. */
export function bouwKookkast({ bouw, gloed, vel }: Werk, meubel: Meubel, toestel: Toestel) {
  const { x, z, hoek, breed, diep, hoog } = meubel;
  for (const een of [bouw, gloed]) een.zet(x, 0, z, draaiing(hoek));
  const nerf = eigenHout(vel, meubel);
  bouw.doos({
    op: [0, 0, diep / 2], maat: [breed, KAST_M - 0.03, diep], kleur: WIT,
    beeld: { voor: nerf, links: nerf, rechts: nerf }, zonder: ['onder', 'achter'],
  });
  bouw.doos({ op: [0, KAST_M - 0.03, diep / 2], maat: [breed + 0.02, 0.03, diep + 0.02], kleur: STAAL });
  bouw.doos({ op: [0, KAST_M, WAND_M / 2], maat: [breed, hoog - KAST_M, WAND_M], kleur: STAAL, zonder: ['achter'] });
  bouw.doos({ op: [0, hoog - KAP_M, diep / 2], maat: [breed, KAP_M, diep], kleur: STAAL });
  for (const kant of [-1, 1]) {
    bouw.doos({ op: [kant * (breed / 2 - 0.015), KAST_M, 0.14], maat: [0.03, hoog - KAST_M - KAP_M, 0.2], kleur: STAAL });
  }
  TOESTEL[toestel]({ bouw, gloed, breed, vrij: hoog - KAP_M - KAST_M });
}
