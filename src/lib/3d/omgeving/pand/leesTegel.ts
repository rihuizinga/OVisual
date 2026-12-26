import * as THREE from 'three';
import type { Tegeluitkomst, Tegelvorm } from './typen';

interface Tabel {
  count: number;
  getPropertyValue: (naam: string, id: number) => unknown;
}

const BEGIN_BAG = /^NL\.IMBAG\.Pand\./;

type Tegeldeel = Pick<THREE.Mesh, 'geometry' | 'userData'>;

function leesPanden(deel: Tegeldeel): Tegelvorm['panden'] {
  const gegevens = deel.userData.structuralMetadata as { tableAccessors?: Tabel[] } | undefined;
  const tabel = gegevens?.tableAccessors?.[0];
  if (!tabel) return [];
  return Array.from({ length: tabel.count }, (_, id) => {
    const jaar = Number(tabel.getPropertyValue('oorspronkelijkBouwjaar', id));
    return {
      bag: String(tabel.getPropertyValue('identificatie', id)).replace(BEGIN_BAG, ''),
      // Het register gebruikt 1005 en 9999 als "onbekend".
      bouwjaar: jaar > 1100 && jaar < 2100 ? jaar : 1980,
      glasdak: Number(tabel.getPropertyValue('rf_is_glass_roof', id)) === 1,
    };
  });
}

/** Haalt de kale vorm uit een geladen tegel. `matrix` rekent om naar meters rond het station. */
export function leesTegel(deel: Tegeldeel, matrix: THREE.Matrix4): Tegelvorm | null {
  const { geometry } = deel;
  const [bron, nummer, index] = [geometry.getAttribute('position'), geometry.getAttribute('_feature_id_0'), geometry.index];
  if (!nummer || !index) return null;
  const plek = new Float32Array(bron.count * 3);
  const gebouw = new Uint16Array(bron.count);
  const punt = new THREE.Vector3();
  for (let i = 0; i < bron.count; i++) {
    punt.fromBufferAttribute(bron, i).applyMatrix4(matrix).toArray(plek, i * 3);
    gebouw[i] = nummer.getX(i);
  }
  return { plek, gebouw, index: Uint32Array.from(index.array), panden: leesPanden(deel) };
}

/** Maakt van de uitkomst een vorm in meters rond het station. */
export function maakVormVan(uit: Tegeluitkomst): THREE.BufferGeometry {
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.BufferAttribute(uit.plek, 3));
  vorm.setAttribute('normal', new THREE.BufferAttribute(uit.normaal, 3));
  vorm.setAttribute('_feature_id_0', new THREE.BufferAttribute(uit.gebouw, 1));
  vorm.setAttribute('vlak', new THREE.BufferAttribute(uit.vlak, 4));
  vorm.setAttribute('zijden', new THREE.BufferAttribute(uit.rand, 3));
  vorm.setAttribute('verf', new THREE.BufferAttribute(uit.verf, 4, true));
  vorm.setAttribute('detail', new THREE.BufferAttribute(uit.detail, 4, true));
  vorm.setIndex(new THREE.BufferAttribute(Uint32Array.from({ length: uit.gebouw.length }, (_, i) => i), 1));
  return vorm;
}

/** Geeft een vorm die al in beeld is de inhoud van een nieuwe, zodat wie de oude vasthoudt hem ook kan opruimen. */
export function zetVormOver(nieuw: THREE.BufferGeometry, bestaand: THREE.BufferGeometry) {
  bestaand.dispose();
  for (const [naam, rij] of Object.entries(nieuw.attributes)) bestaand.setAttribute(naam, rij);
  bestaand.setIndex(nieuw.index);
  bestaand.clearGroups();
  bestaand.boundingBox = bestaand.boundingSphere = null;
}
