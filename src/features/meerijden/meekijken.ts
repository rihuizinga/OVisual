import * as THREE from 'three';
import type { Toneel } from '@/lib/3d/omgeving/toneel';
import type { PadPlek } from '@/lib/3d/spoor/spoorpad';
import { SPOOR_Y } from '@/lib/3d/spoor/wereld';
import type { Raamplek } from './raamplek';

export const UITZICHTEN = { naast: 'Naast', voorop: 'Voorop', raam: 'Raam', boven: 'Boven' } as const;
export type Uitzicht = keyof typeof UITZICHTEN;

type Plek = [vooruit: number, opzij: number, hoog: number];

/** Op je stoel draai je rond je eigen hoofd; buiten de trein kun je ver weg zoomen. */
const AFSTAND = { stoel: [0.3, 0.6], buiten: [3, 900] } as const;
/** Vanaf hier tekent de camera; op je stoel zit de ruit vlak naast je. */
const NABIJ = { stoel: 0.05, buiten: 0.3 } as const;

/** Vanaf je stoel schuin vooruit naar buiten; het punt waar je omheen draait ligt vlak voor je. */
function vanafStoel({ opzij, hoogte }: Raamplek): { van: Plek; naar: Plek } {
  const oog = hoogte + SPOOR_Y;
  return { van: [0, opzij, oog], naar: [0.4, opzij + 0.28, oog - 0.05] };
}

/** Vanaf de voorkant van de trein; `opzij` is rechts in de rijrichting. */
function standen(lengte: number): Record<Uitzicht, { van: Plek; naar: Plek }> {
  return {
    naast: { van: [17, 13, 5], naar: [-12, 0, 2.2] },
    voorop: { van: [1.2, 0, 3.1], naar: [60, 0, 1.2] },
    raam: { van: [-lengte / 2, 1.75, 3.4], naar: [-lengte / 2 + 14, 40, 1.5] },
    boven: { van: [-lengte - 90, 40, 95], naar: [40, 0, 0] },
  };
}

/** Laat de camera met de trein meebewegen; draaien en zoomen blijft gewoon mogelijk. */
export function maakMeekijker({ camera, bediening, belicht, kijk }: Toneel) {
  let vorige: PadPlek | null = null;
  const as = new THREE.Vector3(0, 1, 0);

  return {
    /** `anker` is de neus van de trein, of met een `stoel` de plek van die stoel. */
    zet(uitzicht: Uitzicht, anker: PadPlek, lengte: number, stoel: Raamplek | null) {
      const plek = ([vooruit, opzij, hoog]: Plek) =>
        new THREE.Vector3(anker.x + anker.dx * vooruit - anker.dz * opzij, hoog, anker.z + anker.dz * vooruit + anker.dx * opzij);
      const { van, naar } = stoel ? vanafStoel(stoel) : standen(lengte)[uitzicht];
      [bediening.minDistance, bediening.maxDistance] = stoel ? AFSTAND.stoel : AFSTAND.buiten;
      camera.near = stoel ? NABIJ.stoel : NABIJ.buiten;
      camera.updateProjectionMatrix();
      kijk(plek(van), plek(naar));
      vorige = anker;
    },
    volg(neus: PadPlek) {
      if (vorige) {
        const { x, z, dx, dz } = vorige;
        const hoek = Math.atan2(-neus.dz, neus.dx) - Math.atan2(-dz, dx);
        const oud = new THREE.Vector3(x, 0, z);
        for (const punt of [camera.position, bediening.target]) {
          punt.sub(oud).applyAxisAngle(as, hoek);
          punt.x += neus.x;
          punt.z += neus.z;
        }
        camera.lookAt(bediening.target);
      }
      vorige = neus;
      belicht(new THREE.Vector3(neus.x - neus.dx * 30, 0, neus.z - neus.dz * 30));
    },
    /** Het middelpunt van de wereld is verschoven. */
    verschuif(verschil: THREE.Vector3) {
      camera.position.add(verschil);
      bediening.target.add(verschil);
      if (vorige) vorige = { ...vorige, x: vorige.x + verschil.x, z: vorige.z + verschil.z };
    },
  };
}
