import * as THREE from 'three';
import { kleur } from '../bouwer';
import type { Werk } from '../koeling';
import type { Stijl } from './stijl';

const [DONKER, LICHT] = [kleur('#24272b'), kleur('#ffd9a0', 1.6)];

/** Hanglamp aan een snoer: een kap met een warm peertje, of een lampion die zelf licht geeft. */
export function hanglamp({ bouw, gloed }: Werk, [x, y, z]: readonly [number, number, number], plafond: number, lamp: Stijl['lamp']) {
  bouw.zet(x, 0, z);
  gloed.zet(x, 0, z);
  const top = lamp.vorm === 'lampion' ? 0.32 : 0.2;
  bouw.doos({ op: [0, y + top, 0], maat: [0.008, plafond - y - top, 0.008], kleur: DONKER, zonder: ['onder', 'boven'] });
  if (lamp.vorm === 'lampion') {
    gloed.neem(new THREE.SphereGeometry(0.17, 14, 8).scale(1, 0.88, 1).translate(0, y + 0.16, 0), kleur(lamp.kleur, 1.05));
    for (const op of [y + 0.005, y + 0.295]) bouw.neem(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 10).translate(0, op, 0), DONKER);
    return;
  }
  const kap = lamp.vorm === 'koepel'
    ? new THREE.SphereGeometry(0.2, 16, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.95, 1).translate(0, y + 0.01, 0)
    : new THREE.CylinderGeometry(0.035, 0.16, 0.2, 14, 1, true).translate(0, y + 0.1, 0);
  const rond = lamp.vorm === 'koepel' ? 0.19 : 0.15;
  bouw.neem(kap, kleur(lamp.kleur));
  gloed.neem(new THREE.CylinderGeometry(rond, rond, 0.004, 14).translate(0, y + 0.012, 0), LICHT);
}
