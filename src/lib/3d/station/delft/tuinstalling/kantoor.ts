import * as THREE from 'three';
import type { Bouwsel } from '../../../fiets';
import type { Punt } from '../../../spoor/spoorpad';
import type { Hindernis } from '../../../wereld/typen';
import { HAL_HOOG, KANTOOR, KANTOOR_GLAS_M } from './plan';

const LAMELLEN = 8;

/** Rooster van schuine witte lamellen, van de vloer tot het glas. */
function bouwRooster(b: Bouwsel, van: Punt, tot: Punt) {
  const [dx, dz] = [tot[0] - van[0], tot[1] - van[1]];
  const [lang, hoek] = [Math.hypot(dx, dz), -Math.atan2(dz, dx)];
  const zet = (breed: number, hoog: number, dik: number, y: number, kantel = 0, deel = 0.5) => new THREE.BoxGeometry(breed, hoog, dik)
    .rotateX(kantel).rotateY(hoek).translate(van[0] + dx * deel, y, van[1] + dz * deel);
  b.vorm(zet(lang, KANTOOR_GLAS_M, 0.04, KANTOOR_GLAS_M / 2), 'kunststof');
  const steek = (KANTOOR_GLAS_M - 0.14) / LAMELLEN;
  // Het rooster staat aan twee kanten schuin, zodat het van binnen en van buiten hetzelfde is.
  for (let i = 0; i < LAMELLEN; i++) {
    for (const kant of [-1, 1]) b.vorm(zet(lang, 0.075, 0.02, 0.1 + (i + 0.5) * steek, kant * 0.45).translate(
      Math.sin(hoek) * kant * 0.05, 0, Math.cos(hoek) * kant * 0.05,
    ), 'wit');
  }
  b.vorm(zet(lang + 0.12, 0.05, 0.18, KANTOOR_GLAS_M - 0.025), 'wit');
  b.vorm(zet(lang + 0.12, 0.08, 0.16, HAL_HOOG - 0.04), 'staal');
  const ruiten = Math.max(1, Math.round(lang / 1.7));
  for (let i = 0; i <= ruiten; i++) {
    b.vorm(zet(0.05, HAL_HOOG - KANTOOR_GLAS_M, 0.07, (HAL_HOOG + KANTOOR_GLAS_M) / 2, 0, i / ruiten), 'staal');
  }
}

/** Lichte balie met een scherm, een stoel en een kast, midden in het huisje. */
function richtIn(b: Bouwsel, [x, z]: Punt) {
  b.doos([x - 0.35, 0.74, -z], [0.75, 0.05, 2], 'hout');
  for (const eind of [-0.95, 0.95]) b.doos([x - 0.35, 0.37, -(z + eind)], [0.7, 0.72, 0.05], 'wit');
  b.doos([x - 0.45, 1.06, -(z - 0.3)], [0.04, 0.34, 0.56], 'zwart');
  b.doos([x - 0.45, 0.82, -(z - 0.3)], [0.05, 0.14, 0.05], 'zwart');
  b.doos([x + 0.45, 0.48, -(z - 0.2)], [0.46, 0.08, 0.46], 'zwart');
  b.doos([x + 0.68, 0.86, -(z - 0.2)], [0.06, 0.6, 0.44], 'zwart');
  b.buis([x + 0.45, 0.04, -(z - 0.2)], [x + 0.45, 0.45, -(z - 0.2)], 0.03, 'chroom', 6);
  b.doos([x + 0.2, 0.55, -(z - 1.38)], [1.4, 1.1, 0.4], 'verzinkt');
}

/** Glazen huisje van de beheerder bij de ingang: donkergroen glas met een rooster eronder, en binnen gewone kleuren. */
export function bouwKantoor(b: Bouwsel): Hindernis[] {
  const [zo, no, nw, zw] = KANTOOR as [Punt, Punt, Punt, Punt];
  richtIn(b, [(zw[0] + no[0]) / 2, (zw[1] + no[1]) / 2]);
  return ([[zo, no], [no, nw], [nw, zw], [zw, zo]] as const).map(([van, tot]) => {
    bouwRooster(b, van, tot);
    const [dx, dz] = [tot[0] - van[0], tot[1] - van[1]];
    const lang = Math.hypot(dx, dz);
    const [nx, nz] = [(-dz / lang) * 0.08, (dx / lang) * 0.08];
    const vlak: Punt[] = [
      [van[0] + nx, van[1] + nz], [tot[0] + nx, tot[1] + nz], [tot[0] - nx, tot[1] - nz], [van[0] - nx, van[1] - nz],
    ];
    return { vlak, van: 0, tot: HAL_HOOG };
  });
}
