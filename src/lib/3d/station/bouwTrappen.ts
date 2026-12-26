import * as THREE from 'three';
import type { Opgang } from '@/services/ov/types';
import { PIJL } from '@/lib/looptekst';
import { maakBord } from '../borden/maakBord';
import type { Materialen } from '../spoor/materialen';
import type { Punt } from '../spoor/spoorpad';
import { PERRON_Y, VERDIEPING_M, type Projectie } from '../spoor/wereld';

const BREEDTE = 2.6;
const TREDE = 0.32;

export interface Trap {
  /** Waar je op het perron de trap op stapt. */
  begin: Punt;
  eind: Punt;
  richting: Opgang['richting'];
}

/** Pijl boven elke trap: omhoog of omlaag. */
export function bouwPijlborden(trappen: Trap[]): THREE.Sprite[] {
  return trappen.map(({ begin, richting }) => {
    const bord = maakBord(PIJL[richting], 'gewoon');
    bord.position.set(begin[0], PERRON_Y + 2.6, begin[1]);
    return bord;
  });
}

export function maakTrappen(opgangen: Opgang[], naar: Projectie): Trap[] {
  return opgangen.map(({ laag, hoog, richting }) => {
    const [onder, boven] = [naar([laag.lat, laag.lng]), naar([hoog.lat, hoog.lng])];
    return richting === 'omhoog' ? { begin: onder, eind: boven, richting } : { begin: boven, eind: onder, richting };
  }).filter(({ begin, eind }) => Math.hypot(eind[0] - begin[0], eind[1] - begin[1]) > 1.5);
}

/** Opening in de vloer voor een trap naar beneden. */
export function trapgat({ begin, eind }: Trap): Punt[] {
  const lengte = Math.hypot(eind[0] - begin[0], eind[1] - begin[1]);
  const [nx, nz] = [(-(eind[1] - begin[1]) / lengte) * (BREEDTE / 2), ((eind[0] - begin[0]) / lengte) * (BREEDTE / 2)];
  return [[begin[0] + nx, begin[1] + nz], [eind[0] + nx, eind[1] + nz], [eind[0] - nx, eind[1] - nz], [begin[0] - nx, begin[1] - nz]];
}

/** Echte treden die zichtbaar stijgen of dalen, met leuningen. */
export function bouwTrappen(trappen: Trap[], materialen: Materialen): THREE.Group {
  const groep = new THREE.Group();
  for (const { begin, eind, richting } of trappen) {
    const [dx, dz] = [eind[0] - begin[0], eind[1] - begin[1]];
    const lengte = Math.hypot(dx, dz);
    const hoogte = Math.min(VERDIEPING_M, lengte * 0.62) * (richting === 'omhoog' ? 1 : -1);
    const aantal = Math.max(4, Math.round(lengte / TREDE));
    const hoek = Math.atan2(-dz, dx);
    const treden = new THREE.InstancedMesh(new THREE.BoxGeometry(lengte / aantal + 0.02, 0.2, BREEDTE), materialen.trede, aantal);
    const neuzen = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.02, BREEDTE), materialen.neus, aantal);
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < aantal; i++) {
      const t = (i + 0.5) / aantal;
      const y = PERRON_Y + hoogte * ((i + (hoogte > 0 ? 1 : 0)) / aantal) - 0.1;
      treden.setMatrixAt(i, matrix.makeRotationY(hoek).setPosition(begin[0] + dx * t, y, begin[1] + dz * t));
      const rand = (i + (hoogte > 0 ? 0.08 : 0.92)) / aantal;
      neuzen.setMatrixAt(i, matrix.makeRotationY(hoek).setPosition(begin[0] + dx * rand, y + 0.11, begin[1] + dz * rand));
    }
    treden.castShadow = treden.receiveShadow = true;
    groep.add(treden, neuzen);

    const helling = Math.atan2(hoogte, lengte);
    for (const kant of [-1, 1]) {
      const leuning = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(lengte, hoogte), 1, 0.05), materialen.hek);
      leuning.rotation.set(0, hoek, helling, 'YXZ');
      leuning.position.set((begin[0] + eind[0]) / 2, PERRON_Y + hoogte / 2 + 0.55, (begin[1] + eind[1]) / 2);
      leuning.translateZ((kant * BREEDTE) / 2);
      groep.add(leuning);
    }
  }
  return groep;
}
