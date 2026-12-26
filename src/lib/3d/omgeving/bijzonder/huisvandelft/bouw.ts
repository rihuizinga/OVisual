import * as THREE from 'three';
import type { Punt } from '../../../spoor/spoorpad';
import type { maakMaterialen } from './materialen';
import { DIEP_M, maakRaster } from './raster';
import type { Balk, Ruit } from './typen';

/** Verder weg dan dit zie je het verschil niet meer en volstaat de eenvoudige vorm, in meters. */
const VER_WEG_M = 420;

/** Eén vorm voor alle strookjes glas; `ruit` vertelt de grafische kaart kolom, hoogte, rij en soort. */
function bouwRuiten(ruiten: readonly Ruit[], naarBuiten: number): THREE.BufferGeometry {
  const [plek, normaal, gegevens, volgorde]: [number[], number[], number[], number[]] = [[], [], [], []];
  for (const { a, b, onder, boven, bovenB = boven, naarVoren = 0, kolommen, rij, soort } of ruiten) {
    const ver = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const buiten: Punt = [-(b[1] - a[1]) / ver, (b[0] - a[0]) / ver];
    const eerste = plek.length / 3;
    // De kant van de wand maakt dat gelijke vakken op verschillende gevels toch anders zijn.
    const zaad = rij + 16 * Math.round(Math.atan2(buiten[1], buiten[0]) * 4 + 16);
    const op = naarBuiten + naarVoren;
    for (const [[x, z], kolom, bovenkant] of [[a, kolommen[0], boven], [b, kolommen[1], bovenB]] as const) {
      for (const y of [onder, bovenkant]) {
        plek.push(x + buiten[0] * op, y, z + buiten[1] * op);
        normaal.push(buiten[0], 0, buiten[1]);
        gegevens.push(kolom, y - onder, zaad, soort);
      }
    }
    volgorde.push(eerste, eerste + 2, eerste + 1, eerste + 1, eerste + 2, eerste + 3);
  }
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plek, 3));
  vorm.setAttribute('normal', new THREE.Float32BufferAttribute(normaal, 3));
  vorm.setAttribute('ruit', new THREE.Float32BufferAttribute(gegevens, 4));
  return vorm.setIndex(volgorde);
}

function bouwBalken(balken: readonly Balk[], materiaal: THREE.Material): THREE.InstancedMesh {
  const doos = new THREE.BoxGeometry(1, 1, 1);
  const reeks = new THREE.InstancedMesh(doos, materiaal, balken.length);
  const matrix = new THREE.Matrix4();
  balken.forEach(({ midden, richting: [dx, dz], maat: [lang, hoog, diep], stijging = 0 }, i) => {
    matrix.set(dx * lang, 0, -dz * diep, midden[0], stijging, hoog, 0, midden[1], dz * lang, 0, dx * diep, midden[2], 0, 0, 0, 1);
    reeks.setMatrixAt(i, matrix);
  });
  reeks.computeBoundingSphere();
  return reeks;
}

/** Alle terrassen en daken als platte vlakken in één vorm. */
function bouwDaken(daken: ReturnType<typeof maakRaster>['daken']): THREE.BufferGeometry {
  const [plek, normaal]: [number[], number[]] = [[], []];
  for (const { rand, hoogte } of daken) {
    const omtrek = rand.map(([x, z]) => new THREE.Vector2(x, -z));
    for (const hoeken of THREE.ShapeUtils.triangulateShape(omtrek, [])) {
      for (const i of hoeken) {
        plek.push(rand[i!]![0], hoogte, rand[i!]![1]);
        normaal.push(0, 1, 0);
      }
    }
  }
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plek, 3));
  return vorm.setAttribute('normal', new THREE.Float32BufferAttribute(normaal, 3));
}

/** Bouwt het gebouw rond zijn zuidoosthoek: van dichtbij met een echt raster, van ver met geschilderde vlakken. */
export function bouwHuisVanDelft(materialen: ReturnType<typeof maakMaterialen>): THREE.LOD {
  const { balken, ruiten, toppen, daken } = maakRaster();
  const dak = bouwDaken(daken);
  const dichtbij = new THREE.Group();
  dichtbij.add(
    bouwBalken(balken, materialen.tegels), new THREE.Mesh(bouwRuiten(ruiten, 0), materialen.glas), new THREE.Mesh(dak, materialen.dak),
  );
  const veraf = new THREE.Group();
  veraf.add(new THREE.Mesh(bouwRuiten([...ruiten, ...toppen], DIEP_M), materialen.ver), new THREE.Mesh(dak, materialen.dak));
  const geheel = new THREE.LOD();
  geheel.addLevel(dichtbij, 0);
  geheel.addLevel(veraf, VER_WEG_M, 0.05);
  geheel.traverse((deel) => {
    if (deel instanceof THREE.Mesh) deel.castShadow = deel.receiveShadow = true;
  });
  return geheel;
}
