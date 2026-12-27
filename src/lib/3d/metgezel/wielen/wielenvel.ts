import * as THREE from 'three';
import { maakFietsmateriaal } from '../../fiets/vorm/materiaal';
import type { Houding } from '../../wereld/typen';
import { WIELMAAT, type Wielsoort } from './maten';
import { AANTAL_WIELEN, vormWiel, vormWielgoed } from './vormen';

const [stand, wielstand, schaal] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()];
const tint = new THREE.Color();

/** Kinderwagens, buggy's en rollators: per soort één tekenopdracht, en één voor alle wielen samen. */
export function maakWielenvel(meeste: number, grof = false) {
  const { materiaal } = maakFietsmateriaal();
  const vel = (vorm: THREE.BufferGeometry, aantal: number) => {
    const mesh = new THREE.InstancedMesh(vorm, materiaal, aantal);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    return mesh;
  };
  const wielen = vel(vormWiel(grof), meeste * AANTAL_WIELEN);
  const maak = (soort: Wielsoort) => vel(vormWielgoed(soort, grof), meeste);
  const lijven = { kinderwagen: maak('kinderwagen'), buggy: maak('buggy'), rollator: maak('rollator') };
  const alles = [...Object.values(lijven), wielen];
  // De kleur bestaat vanaf het begin, anders maakt de kaart het materiaal later opnieuw.
  tint.set('#fff');
  for (const mesh of alles) for (let i = 0; i < mesh.instanceMatrix.count; i++) mesh.setColorAt(i, tint);
  return {
    alles,
    begin: () => alles.forEach((mesh) => void (mesh.count = 0)),
    /** `gerold` is hoeveel meter hij al heeft gereden. */
    voeg(soort: Wielsoort, { x, y, z, hoek }: Houding, kleurnr: number, gerold: number) {
      const { kleuren, wielen: plekken } = WIELMAAT[soort];
      const mesh = lijven[soort];
      const i = mesh.count++;
      stand.makeRotationY(-hoek).setPosition(x, y, z);
      mesh.setMatrixAt(i, stand);
      mesh.setColorAt(i, tint.set(kleuren[kleurnr % kleuren.length]!));
      for (const { x: opzij, vooruit, straal, breed } of plekken) {
        wielstand.makeRotationX(-gerold / straal).setPosition(opzij, straal, -vooruit).premultiply(stand);
        wielen.setMatrixAt(wielen.count++, wielstand.multiply(schaal.makeScale(breed, straal, straal)));
      }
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
