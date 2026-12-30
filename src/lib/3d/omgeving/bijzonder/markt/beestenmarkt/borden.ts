import * as THREE from 'three';
import { BORDLETTER } from '../../../../borden/tekenSpoorbord';
import { maakStandplaats, type Werkstuk } from '../neerzetten';
import { HOEK, ZAKEN } from './plein';

const [BREED_M, HOOG_M, MIDDEN_Y] = [1.7, 0.4, 1.35];
const [VEL_BREED, REGEL] = [544, 128];
/** Verder weg lees je ze niet meer; weghalen doen we iets later, zodat het niet knippert. */
const [DICHTBIJ_M, WEG_M] = [100, 120];

function tekenNamen(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [VEL_BREED, REGEL * ZAKEN.length];
  const stift = canvas.getContext('2d');
  if (stift) {
    stift.fillStyle = '#23211e';
    stift.fillRect(0, 0, canvas.width, canvas.height);
    stift.fillStyle = '#f1e7d0';
    [stift.textAlign, stift.textBaseline, stift.font] = ['center', 'middle', `600 68px ${BORDLETTER}`];
    ZAKEN.forEach(({ naam }, i) => stift.fillText(naam, VEL_BREED / 2, (i + 0.52) * REGEL, VEL_BREED - 40));
  }
  const beeld = new THREE.CanvasTexture(canvas);
  [beeld.colorSpace, beeld.anisotropy] = [THREE.SRGBColorSpace, 4];
  return beeld;
}

/** Alle borden in één vorm: van twee kanten te lezen, op twee paaltjes. */
function bouwBorden(): THREE.BufferGeometry {
  const [plekken, uv, index]: [number[], number[], number[]] = [[], [], []];
  const plek = new THREE.Vector3();
  /** Rechthoek die naar voren kijkt; `regel` is het stuk van het vel. */
  const vlak = (matrix: THREE.Matrix4, [x, y, breed, hoog]: readonly number[], [u0, v0, u1, v1]: readonly number[]) => {
    const begin = plekken.length / 3;
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) {
      plek.set(x! + (i - 0.5) * breed!, y! + (j - 0.5) * hoog!, 0.02).applyMatrix4(matrix);
      plekken.push(plek.x, plek.y, plek.z);
      uv.push(i ? u1! : u0!, j ? v1! : v0!);
    }
    index.push(begin, begin + 1, begin + 2, begin, begin + 2, begin + 3);
  };
  ZAKEN.forEach(({ x, z, draai = 0 }, i) => {
    const [onder, boven] = [1 - (i + 1) / ZAKEN.length, 1 - i / ZAKEN.length];
    // Een hoekje van het vel is effen donker: dat is de verf van de paaltjes.
    const verf = [0.002, boven - 0.004, 0.004, boven - 0.002];
    for (const kant of [0, 180]) {
      const matrix = new THREE.Matrix4().makeRotationY(THREE.MathUtils.degToRad(draai + kant)).setPosition(x, 0, z);
      vlak(matrix, [0, MIDDEN_Y, BREED_M, HOOG_M], [0, onder, 1, boven]);
      for (const opzij of [-0.75, 0.75]) vlak(matrix, [opzij, (MIDDEN_Y - HOOG_M / 2) / 2, 0.05, MIDDEN_Y - HOOG_M / 2], verf);
    }
  });
  const vorm = new THREE.BufferGeometry().setIndex(index);
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plekken, 3));
  vorm.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  vorm.computeVertexNormals();
  return vorm;
}

/** Naamborden van de zaken bij hun terras; ze bestaan alleen als je in de buurt bent. */
export function maakNaamborden(): Werkstuk {
  const { groep, zet, ver, voegToe } = maakStandplaats(HOEK);
  let bord: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> | null = null;
  function ruimOp() {
    bord?.removeFromParent();
    bord?.geometry.dispose();
    bord?.material.map?.dispose();
    bord?.material.dispose();
    bord = null;
  }
  return {
    groep, zet,
    ververs(camera) {
      const afstand = ver(camera);
      if (afstand > WEG_M) ruimOp();
      if (!bord && afstand <= DICHTBIJ_M) {
        bord = voegToe(new THREE.Mesh(bouwBorden(), new THREE.MeshStandardMaterial({ map: tekenNamen(), roughness: 0.7 })));
      }
      return false;
    },
    opruimen() {
      ruimOp();
      groep.removeFromParent();
    },
  };
}
