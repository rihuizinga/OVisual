import * as THREE from 'three';
import { maakFietsmateriaal } from '../../fiets/vorm/materiaal';
import { TASMAAT, vormTas, type Handtas } from './vormen';

const tint = new THREE.Color();

/** Alle tassen in handen: per soort één tekenopdracht. */
export function maakTassenvel(meeste: number) {
  const { materiaal } = maakFietsmateriaal();
  const maak = (soort: Handtas) => {
    const mesh = new THREE.InstancedMesh(vormTas(soort), materiaal, meeste);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    tint.set('#fff');
    for (let i = 0; i < meeste; i++) mesh.setColorAt(i, tint);
    mesh.count = 0;
    return mesh;
  };
  const vellen = { boodschappentas: maak('boodschappentas'), winkeltas: maak('winkeltas') };
  const alles = Object.values(vellen);
  return {
    alles,
    begin: () => alles.forEach((mesh) => void (mesh.count = 0)),
    voeg(soort: Handtas, greep: THREE.Object3D, kleurnr: number) {
      const mesh = vellen[soort];
      const { kleuren } = TASMAAT[soort];
      greep.updateMatrix();
      mesh.setMatrixAt(mesh.count, greep.matrix);
      mesh.setColorAt(mesh.count++, tint.set(kleuren[kleurnr % kleuren.length]!));
    },
    klaar() {
      for (const mesh of alles) {
        mesh.visible = mesh.count > 0;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    },
    opruimen() {
      for (const mesh of alles) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      materiaal.dispose();
    },
  };
}
