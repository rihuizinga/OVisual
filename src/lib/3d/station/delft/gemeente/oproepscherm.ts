import * as THREE from 'three';
import { schermmateriaal } from '../../basis/bordenvel';
import { tekenvel, type Stift } from '../../basis/tekenvel';
import { voegSamen } from '../../basis/vormen';
import { tekenOproep } from './beelden';
import type { Beurt } from './beurt';

export interface Schermvlak {
  x: number;
  y: number;
  z: number;
  /** Kijkt naar het zuiden in plaats van het noorden. */
  zuid: boolean;
}

/** De nummers op alle schermen samen: één tekening en één tekenopdracht. Alleen bij een nieuwe oproep tekenen we opnieuw. */
export function maakOproepscherm(beurt: Beurt, [breed, hoog]: readonly [number, number], vlakken: readonly Schermvlak[]) {
  let stift: Stift | null = null;
  const map = new THREE.CanvasTexture(tekenvel(512, 300, (pen) => (stift = pen)));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const vormen = vlakken.map(({ x, y, z, zuid }) =>
    new THREE.PlaneGeometry(breed, hoog).rotateY(zuid ? 0 : Math.PI).translate(x, y, z));
  const mesh = new THREE.Mesh(voegSamen(vormen), schermmateriaal(map, 0.6, 1));
  let versie = -1;
  mesh.onBeforeRender = () => {
    if (versie === beurt.versie()) return;
    versie = beurt.versie();
    if (stift) tekenOproep(stift, beurt.rij(), beurt.nummer());
    map.needsUpdate = true;
  };
  return mesh;
}
