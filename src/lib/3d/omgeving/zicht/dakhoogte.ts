import * as THREE from 'three';
import { dakOp, maakDakraster, RASTER_M, type Dakraster } from './dakraster';

/** Zo vaak kijken we welke huizen er staan; ze komen en gaan niet elk beeld. */
const VERS_MS = 500;
/** Een nagebouwd ding dat lager is, zoals een terras of een kraam, telt niet als gebouw. */
const GEBOUW_M = 6;
/** Rond elk dak is een rasterstap weggehaald; met deze buren erbij tel je weer tot aan de gevel. */
const BUREN = [[0, 0], [RASTER_M, 0], [-RASTER_M, 0], [0, RASTER_M], [0, -RASTER_M]] as const;
/** Een kaart onthoudt plekken op een meter nauwkeurig. */
const KANT = 1 << 20;

interface Dak { raster: Dakraster; naarTegel: THREE.Matrix4 }

const nagebouwd = new WeakMap<THREE.BufferGeometry, Dakraster | null>();

/** De daken van een zelfgebouwd gebouw, zoals een kerk. Dat meten kost even, dus dat doen we per gebouw één keer. */
function meetNagebouwd({ geometry: vorm }: THREE.Mesh): Dakraster | null {
  if (!vorm.getAttribute('position')?.array.length) return null;
  if (!vorm.boundingBox) vorm.computeBoundingBox();
  return vorm.boundingBox!.max.y > GEBOUW_M ? maakDakraster(vorm, () => true) : null;
}

/** Eén nieuw gebouw per keer; de rest komt bij de volgende keer. */
function dakenIn(groep: THREE.Object3D, isNagebouwd: (deel: THREE.Object3D) => boolean): Dak[] {
  const daken: Dak[] = [];
  let gemeten = false;
  const zet = (deel: THREE.Object3D, raster: Dakraster | null | undefined) =>
    raster && daken.push({ raster, naarTegel: deel.matrixWorld.clone().invert() });
  groep.traverseVisible((deel) => zet(deel, deel.userData.daken as Dakraster | null | undefined));
  for (const kind of groep.children.filter(isNagebouwd)) {
    kind.traverseVisible((deel) => {
      if (!(deel instanceof THREE.Mesh) || deel instanceof THREE.InstancedMesh || deel instanceof THREE.BatchedMesh) return;
      const vorm = deel.geometry as THREE.BufferGeometry;
      if (!nagebouwd.has(vorm) && !gemeten) {
        nagebouwd.set(vorm, meetNagebouwd(deel as THREE.Mesh));
        gemeten = true;
      }
      zet(deel, nagebouwd.get(vorm));
    });
  }
  return daken;
}

/** Hoe hoog het gebouw op deze plek is, in meters boven de straat; min oneindig als er niets staat. */
export function maakDakhoogte(groep: THREE.Object3D, isNagebouwd: (deel: THREE.Object3D) => boolean, nu = () => performance.now()) {
  let [daken, sinds]: [Dak[], number] = [[], -Infinity];
  const bekend = new Map<number, number>();
  const punt = new THREE.Vector3();
  const meet = (x: number, z: number) => {
    let top = -Infinity;
    for (const { raster, naarTegel } of daken) {
      punt.set(x, 0, z).applyMatrix4(naarTegel);
      const straat = punt.y;
      for (const [dx, dz] of BUREN) top = Math.max(top, dakOp(raster, punt.x + dx, punt.z + dz) - straat);
    }
    return top;
  };
  return (x: number, z: number): number => {
    if (nu() - sinds > VERS_MS) {
      [daken, sinds] = [dakenIn(groep, isNagebouwd), nu()];
      bekend.clear();
    }
    const [i, j] = [Math.round(x), Math.round(z)];
    const sleutel = i * KANT + j;
    let top = bekend.get(sleutel);
    if (top === undefined) bekend.set(sleutel, (top = meet(i, j)));
    return top;
  };
}
