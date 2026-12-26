import * as THREE from 'three';
import type { Materialen } from '../spoor/materialen';
import type { Punt } from '../spoor/spoorpad';
import { herhaal, plaat } from '../spoor/vlakken';
import { ligtIn, PERRON_Y } from '../spoor/wereld';
import { lengteas } from './vorm';

const KAP_Y = 5.4;
const LAMP_Y = 5.3;

type Vrij = (plek: { x: number; z: number }) => boolean;

/** Rij palen met lampen midden op elk vlak, van de perronvloer tot aan het dak. */
export function bouwPalen(vlakken: Punt[][], materialen: Materialen, dakY: number, vrij: Vrij = () => true): THREE.Object3D[] {
  const palen = vlakken.flatMap((vlak) => {
    const { midden, richting, half } = lengteas(vlak);
    const aantal = Math.floor((half * 2) / 12);
    return Array.from({ length: aantal }, (_, i) => {
      const langs = (i - (aantal - 1) / 2) * 12;
      return { x: midden[0] + richting[0] * langs, y: (dakY + PERRON_Y) / 2, z: midden[1] + richting[1] * langs, hoek: 0 };
    }).filter((plek) => ligtIn([plek.x, plek.z], vlak) && vrij(plek));
  });
  return [
    herhaal(new THREE.CylinderGeometry(0.12, 0.12, dakY - PERRON_Y, 10), materialen.paal, palen),
    herhaal(new THREE.BoxGeometry(1.6, 0.08, 0.3), materialen.lamp, palen.map((paal) => ({ ...paal, y: Math.min(dakY - 0.1, LAMP_Y) }))),
  ];
}

/** Perronkappen met palen en lampen. */
export function bouwKappen(vlakken: Punt[][], materialen: Materialen): THREE.Object3D[] {
  return [
    ...vlakken.map((vlak) => plaat(vlak, { onder: KAP_Y, dikte: 0.25, materiaal: materialen.kap })),
    ...bouwPalen(vlakken, materialen, KAP_Y),
  ];
}
