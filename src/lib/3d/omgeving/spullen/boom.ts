import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { maakToeval } from '../../fiets/toeval';
import { SCHORS_DEEL } from './kroonbeeld';

/** Hoogte van de boom zoals we hem bouwen; bij het neerzetten wordt hij groter of kleiner. */
export const BOOM_M = 9;
const STAM_M = 2.6;
const KROON = { midden: 5.9, breed: 2.9, hoog: 3.2 };

/** Tak van punt naar punt die dunner wordt, met schors uit de linkerstrook van het beeld. */
function tak(van: THREE.Vector3, tot: THREE.Vector3, dik: number, dun: number, zijden: number): THREE.BufferGeometry {
  const richting = tot.clone().sub(van);
  const vorm = new THREE.CylinderGeometry(dun, dik, richting.length(), zijden, 1, true);
  const uv = vorm.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (0.1 + uv.getX(i) * 0.8) * SCHORS_DEEL, uv.getY(i));
  vorm.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), richting.clone().normalize()));
  return vorm.translate((van.x + tot.x) / 2, (van.y + tot.y) / 2, (van.z + tot.z) / 2);
}

/** Vel met twijgen. De normalen wijzen van het midden van de kroon af, zodat het licht over een ronde kroon valt. */
function vel(breed: number, hoog: number, voet: THREE.Vector3, richting: THREE.Vector3, draai: number): THREE.BufferGeometry {
  const vorm = new THREE.PlaneGeometry(breed, hoog).translate(0, hoog / 2, 0).rotateY(draai);
  vorm.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), richting.clone().normalize()));
  vorm.translate(voet.x, voet.y, voet.z);
  const [uv, plek, normaal] = [vorm.getAttribute('uv'), vorm.getAttribute('position'), vorm.getAttribute('normal')];
  const punt = new THREE.Vector3();
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, SCHORS_DEEL + 0.01 + uv.getX(i) * (0.99 - SCHORS_DEEL));
    punt.fromBufferAttribute(plek, i).sub(new THREE.Vector3(0, KROON.midden - 1.5, 0)).normalize();
    normaal.setXYZ(i, punt.x, punt.y, punt.z);
  }
  return vorm;
}

const heel = (delen: THREE.BufferGeometry[]): THREE.BufferGeometry => {
  const vorm = mergeGeometries(delen)!;
  delen.forEach((deel) => deel.dispose());
  return vorm;
};

/** Een tak van een boom, voor wie er iets in wil hangen. */
export interface Tak {
  van: THREE.Vector3;
  tot: THREE.Vector3;
  dik: number;
}

/** Straatboom met een stam, dikke takken en daaraan vellen met twijgen en blad. Vult `takken` als je die meegeeft. */
export function bouwBoom(zaad: number, takken?: Tak[]): THREE.BufferGeometry {
  const toeval = maakToeval(zaad);
  const top = new THREE.Vector3((toeval() - 0.5) * 0.3, STAM_M, (toeval() - 0.5) * 0.3);
  const kruin = new THREE.Vector3(top.x * 1.5, 6.4, top.z * 1.5);
  const delen = [tak(new THREE.Vector3(0, -0.1, 0), top, 0.2, 0.14, 8), tak(top, kruin, 0.14, 0.05, 6)];
  takken?.push({ van: new THREE.Vector3(), tot: top, dik: 0.2 }, { van: top, tot: kruin, dik: 0.14 });
  const AANTAL = 9;
  for (let i = 0; i < AANTAL; i++) {
    const draai = i * 2.4 + toeval() * 0.6;
    const hoog = i / AANTAL;
    const uit = new THREE.Vector3(Math.cos(draai), 0.75 + hoog * 0.9 + toeval() * 0.3, Math.sin(draai)).normalize();
    const begin = top.clone().lerp(kruin, hoog * 0.85);
    const eind = begin.clone().addScaledVector(uit, KROON.breed * (0.75 - hoog * 0.3));
    delen.push(tak(begin, eind, 0.075, 0.03, 4));
    takken?.push({ van: begin, tot: eind, dik: 0.075 });
    for (const [bij, maat] of [[0.35, 2.7], [0.8, 2.5]] as const) {
      const voet = begin.clone().lerp(eind, bij);
      const naar = uit.clone().add(new THREE.Vector3((toeval() - 0.5) * 0.9, 0.35, (toeval() - 0.5) * 0.9));
      delen.push(vel(maat, maat, voet, naar, toeval() * Math.PI), vel(maat, maat, voet, naar, toeval() * Math.PI + 1.5));
    }
  }
  const bovenin = kruin.clone().setY(5.6);
  delen.push(vel(2.6, 2.6, bovenin, new THREE.Vector3(0.1, 1, 0), 0.4), vel(2.6, 2.6, bovenin, new THREE.Vector3(0, 1, 0.1), 2));
  return heel(delen);
}

/** Dezelfde boom van veraf: een stam, een paar grote vellen, en één liggend vel voor wie er bovenop kijkt. */
export function bouwVerreBoom(): THREE.BufferGeometry {
  const [op, noord] = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1)];
  const voet = new THREE.Vector3(0, STAM_M - 0.2, 0);
  const { breed, hoog } = KROON;
  return heel([
    tak(new THREE.Vector3(0, -0.1, 0), new THREE.Vector3(0, STAM_M + 1.2, 0), 0.19, 0.08, 4),
    ...[0, 1.05, 2.1].map((draai) => vel(breed * 2.1, hoog * 2.05, voet, op, draai)),
    ...[0.35, 0.65].map((deel) => vel(breed * 2, breed * 2, new THREE.Vector3(0, STAM_M + hoog * 2 * deel, breed), noord, 0)),
  ]);
}

/** Heel ver weg: een plaatje dat naar voren (+z) kijkt. */
export function bouwPlatteBoom(): THREE.BufferGeometry {
  const { breed, hoog } = KROON;
  const stam = new THREE.PlaneGeometry(0.34, STAM_M + 1).translate(0, (STAM_M + 1) / 2, 0);
  const uv = stam.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * SCHORS_DEEL * 0.9);
  return heel([stam, vel(breed * 2.1, hoog * 2.05, new THREE.Vector3(0, STAM_M - 0.2, 0), new THREE.Vector3(0, 1, 0), 0)]);
}
