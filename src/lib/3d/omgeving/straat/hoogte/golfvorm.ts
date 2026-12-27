import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import type { Punt } from '../../../spoor/spoorpad';
import type { Driehoek } from '../snijUit';
import { maakGolf } from './golf';

/**
 * Laat een vlak stuk luchtfoto, liggend op hoogte nul en `straal` meter naar elke kant, de hoogte van de straat volgen. Blijft de
 * grond vlak, dan verandert er niets.
 */
export function laatGolven(vorm: THREE.BufferGeometry, straal: number, midden: Coordinaat, deel?: number): THREE.BufferGeometry {
  const golf = maakGolf({ midden, deel });
  if (golf.laagste === 0) return vorm;
  const [plek, index] = [vorm.getAttribute('position'), vorm.getIndex()];
  const punt = (i: number): Punt => {
    const k = index ? index.getX(i) : i;
    return [plek.getX(k), plek.getZ(k)];
  };
  const vlakken = Array.from({ length: (index?.count ?? plek.count) / 3 }, (_, i): Driehoek =>
    [punt(i * 3), punt(i * 3 + 1), punt(i * 3 + 2)]);
  const punten = golf.vouw(vlakken).flat();
  vorm.dispose();
  return new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(punten.flatMap((p) => [p[0], golf.hoogte(p, 0), p[1]]), 3))
    .setAttribute('normal', new THREE.Float32BufferAttribute(punten.flatMap(() => [0, 1, 0]), 3))
    .setAttribute('uv', new THREE.Float32BufferAttribute(punten.flatMap(([x, z]) => [x / (straal * 2) + 0.5, 0.5 - z / (straal * 2)]), 2));
}
