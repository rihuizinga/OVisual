import * as THREE from 'three';
import { laadLuchtfoto } from '@/lib/3d/omgeving/luchtfoto';
import { metSneeuw } from '@/lib/3d/omgeving/sneeuw';
import { bouwSporen } from '@/lib/3d/spoor/bouwSporen';
import type { Materialen } from '@/lib/3d/spoor/materialen';
import { herhaal, stroken } from '@/lib/3d/spoor/vlakken';
import { SPOOR_Y } from '@/lib/3d/spoor/wereld';
import type { Coordinaat } from '@/services/ov/types';
import type { Baan } from './baan';

export const BLOK_M = 300;
const FOTO_STRAAL_M = 210;
const FOTO_PX = 1024;
const TUSSEN_MASTEN_M = 60;
const MAST_OPZIJ_M = 3.4;
const DRAAD_Y = SPOOR_Y + 5.5;

/** Iets in de wereld dat opschuift als het middelpunt verandert. */
export interface Blok {
  groep: THREE.Group;
  midden: Coordinaat;
  opruimen: () => void;
}

/** Vierkant stuk grond met een luchtfoto; onzichtbaar tot de foto er is. */
export function bouwGrondfoto(plek: Coordinaat, straal: number, y: number, klaar: () => void, pixels?: number) {
  const foto = laadLuchtfoto(plek, straal, () => {
    vlak.visible = true;
    klaar();
  }, pixels);
  const vlak = new THREE.Mesh(
    new THREE.PlaneGeometry(straal * 2, straal * 2).rotateX(-Math.PI / 2),
    metSneeuw(new THREE.MeshStandardMaterial({ map: foto, roughness: 0.9 })),
  );
  vlak.position.y = y;
  vlak.receiveShadow = true;
  vlak.visible = false;
  return { vlak, foto };
}

export function ruimOp(groep: THREE.Object3D) {
  groep.removeFromParent();
  groep.traverse((deel) => {
    if (deel instanceof THREE.InstancedMesh) deel.dispose();
    if (deel instanceof THREE.Mesh) deel.geometry.dispose();
  });
}

/** Stuk van je eigen spoor met bovenleiding en een scherpe luchtfoto eronder. */
export function bouwBlok(baan: Baan, nummer: number, materialen: Materialen, vraagBeeld: () => void): Blok {
  const [van, tot] = [nummer * BLOK_M, Math.min(baan.lengte, (nummer + 1) * BLOK_M)];
  const midden = baan.plek((van + tot) / 2);
  const { punten, plekOp } = baan.stuk(van, tot, midden);
  const { vlak, foto } = bouwGrondfoto(midden, FOTO_STRAAL_M, -0.12 + (nummer % 3) * 0.02, vraagBeeld, FOTO_PX);

  const masten = Array.from({ length: Math.floor((tot - van) / TUSSEN_MASTEN_M) }, (_, i) => {
    const { x, z, dx, dz } = plekOp(van + (i + 0.5) * TUSSEN_MASTEN_M);
    const opzij = (afstand: number) => ({ x: x - dz * afstand, z: z + dx * afstand, hoek: Math.atan2(-dz, dx) });
    return { paal: { ...opzij(MAST_OPZIJ_M), y: 3.5 }, arm: { ...opzij(MAST_OPZIJ_M / 2 - 0.2), y: DRAAD_Y + 0.9 } };
  });
  const groep = new THREE.Group();
  const palen = herhaal(new THREE.BoxGeometry(0.22, 7, 0.22), materialen.paal, masten.map(({ paal }) => paal));
  palen.castShadow = true;
  groep.add(
    vlak,
    ...bouwSporen([punten], materialen),
    palen,
    herhaal(new THREE.BoxGeometry(0.08, 0.08, MAST_OPZIJ_M + 0.6), materialen.paal, masten.map(({ arm }) => arm)),
    stroken([punten], [{ van: -0.02, tot: 0.02 }], DRAAD_Y, materialen.paal),
  );
  return {
    groep,
    midden,
    opruimen() {
      ruimOp(groep);
      foto.dispose();
      vlak.material.dispose();
    },
  };
}
