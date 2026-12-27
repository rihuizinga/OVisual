import * as THREE from 'three';
import { draaiing } from '../../indeling/stelsel';
import type { Meubel } from '../../indeling/typen';
import { kleur, type Kleur } from '../bouwer';
import type { Werk } from '../koeling';

const [STAAL, DONKER, GLOEI] = [kleur('#b4babe'), kleur('#24272b'), kleur('#ff7a2a', 1.7)];
const [BLAD_Y, BREED, DIEP, HOOG] = [0.89, 0.78, 0.38, 0.52];
/** Het vlees: van onderaf gemeten, met de straal op die hoogte. Onderaan is er het meeste af gesneden. */
const VLEES = [[0, 0.07], [0.03, 0.105], [0.11, 0.115], [0.21, 0.14], [0.31, 0.155], [0.37, 0.145], [0.39, 0.04]] as const;
const TINTEN: readonly Kleur[] = [kleur('#8a4a26'), kleur('#a4602f'), kleur('#6f3a1e')];

/** Staande grill met een spit vlees voor de gloeiende platen, op het werkblad achter de toonbank. */
export function bouwSpit({ bouw, gloed }: Werk, { x, z, hoek }: Meubel, rechts: number) {
  for (const een of [bouw, gloed]) een.zet(x, 0, z, draaiing(hoek));
  bouw.doos({ op: [rechts, BLAD_Y, DIEP / 2], maat: [BREED, 0.05, DIEP], kleur: STAAL, zonder: ['onder'] });
  bouw.doos({ op: [rechts, BLAD_Y + 0.05, 0.03], maat: [BREED, HOOG, 0.05], kleur: STAAL });
  bouw.doos({ op: [rechts, BLAD_Y + HOOG, DIEP / 2], maat: [BREED, 0.06, DIEP], kleur: STAAL });
  for (const kant of [-1, 1]) {
    bouw.doos({ op: [rechts + kant * (BREED / 2 - 0.015), BLAD_Y + 0.05, 0.13], maat: [0.03, HOOG - 0.05, 0.16], kleur: STAAL });
  }
  for (let i = 0; i < 4; i++) {
    const y = BLAD_Y + 0.11 + i * 0.1;
    gloed.doos({ op: [rechts, y, 0.062], maat: [BREED - 0.12, 0.075, 0.012], kleur: GLOEI, zonder: ['achter'] });
  }
  bouw.buis([rechts, BLAD_Y + 0.05, 0.2], 0.008, HOOG - 0.05, DONKER, 6);
  // Schijf voor schijf net een andere tint, zodat je de laagjes ziet.
  VLEES.slice(1).forEach(([boven, dik], i) => {
    const [onder, dun] = VLEES[i]!;
    const plak = new THREE.CylinderGeometry(dik, dun, boven - onder, 14, 1, i > 0 && i < VLEES.length - 2);
    bouw.neem(plak.translate(rechts, BLAD_Y + 0.08 + (onder + boven) / 2, 0.2), TINTEN[i % TINTEN.length]!);
  });
}
