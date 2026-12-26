import * as THREE from 'three';
import { vormVeraf } from '../../fiets/vorm/veraf';
import type { Meubel } from '../../station/basis/inrichting';
import type { Brugrand } from '../straat/kaart/brugranden';
import { toeval } from '../pand/uiterlijk/toeval';
import type { Ding } from './plaats';

const SOORTEN = ['brugfiets1', 'brugfiets2', 'brugfiets3'] as const;
export type Brugfiets = (typeof SOORTEN)[number];
const KLEUREN = ['#1c1e22', '#2f4f6f', '#6d2a26'];

/** Zoveel ruimte krijgt een fiets langs de leuning, en zo ver staat hij ervandaan. */
const [LANGS_M, VAN_RAND_M] = [2.3, 0.42];
const BEZET = 0.55;

/** De eenvoudige fiets uit de stalling, met zijn lak alvast in kleur; hij leunt een beetje tegen de reling. */
function fiets(kleur: string, fijn: 0 | 1): THREE.BufferGeometry {
  const vorm = vormVeraf('moederfiets', fijn);
  const [stof, tint, lak] = [vorm.getAttribute('stof'), vorm.getAttribute('color'), new THREE.Color(kleur)];
  const nieuw = new Float32Array(stof.count * 3);
  for (let i = 0; i < stof.count; i++) {
    nieuw.set([stof.getX(i), stof.getY(i), stof.getZ(i)], i * 3);
    if (stof.getW(i) === 1) tint.setXYZ(i, lak.r, lak.g, lak.b);
  }
  vorm.setAttribute('stof', new THREE.BufferAttribute(nieuw, 3));
  vorm.setIndex(Array.from({ length: stof.count }, (_, i) => i));
  return vorm.rotateZ(-0.12);
}

export const BRUGFIETSEN = Object.fromEntries(SOORTEN.map((soort, i): [Brugfiets, Meubel] => [soort, {
  dichtbij: fiets(KLEUREN[i]!, 1), ver: fiets(KLEUREN[i]!, 0), voet: [0.6, 1.8], hoogte: 1.1, zicht: 90,
}])) as Record<Brugfiets, Meubel>;

/** Zet hier en daar een fiets tegen de brugleuning. Waar er een staat is verzonnen; de kaart kent alleen rekken. */
export function zetBrugfietsen(randen: readonly Brugrand[]): Ding[] {
  return randen.flatMap(({ a, b }) => {
    const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [rx, rz] = [(b[0] - a[0]) / lengte, (b[1] - a[1]) / lengte];
    const naam = `brug ${a[0].toFixed(1)} ${a[1].toFixed(1)}`;
    return Array.from({ length: Math.floor(lengte / LANGS_M) }, (_, i): Ding | null => {
      if (toeval(naam, i) > BEZET) return null;
      const s = (i + 0.5) * LANGS_M + (toeval(naam, i + 50) - 0.5) * 0.3;
      return {
        soort: SOORTEN[Math.floor(toeval(naam, i + 100) * 3) % 3]!, x: a[0] + rx * s + rz * VAN_RAND_M, y: 0,
        z: a[1] + rz * s - rx * VAN_RAND_M, hoek: Math.atan2(rx, -rz), hard: true,
      };
    }).filter((ding) => ding !== null);
  });
}
