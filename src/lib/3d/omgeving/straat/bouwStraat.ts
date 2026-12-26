import * as THREE from 'three';
import { vloermateriaal, type Verte, type Vloerwens } from '../../materiaal';
import type { Randvorm } from './randen';
import { berekenStraat } from './rekenaar';
import type { Straatvraag } from './rekenStraat';
import type { Grondvorm } from './typen';

/** Dichterbij zie je stenen, verder weg de luchtfoto; ertussen loopt het over. */
const OVERGANG_M = [140, 320] as const;

interface Straatopzet extends Straatvraag {
  foto: THREE.Texture;
}

function vloerGeometrie({ plekken, richting, verf, index }: Grondvorm): THREE.BufferGeometry {
  const vorm = new THREE.BufferGeometry();
  const normalen = new Float32Array(plekken.length);
  for (let i = 1; i < normalen.length; i += 3) normalen[i] = 1;
  vorm.setAttribute('position', new THREE.BufferAttribute(plekken, 3));
  vorm.setAttribute('normal', new THREE.BufferAttribute(normalen, 3));
  vorm.setAttribute('richting', new THREE.BufferAttribute(richting, 2));
  vorm.setAttribute('verf', new THREE.BufferAttribute(verf, 3, true));
  vorm.setIndex(new THREE.BufferAttribute(index, 1));
  return vorm;
}

function randGeometrie({ plekken, normalen, uv }: Randvorm): THREE.BufferGeometry {
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.BufferAttribute(plekken, 3));
  vorm.setAttribute('normal', new THREE.BufferAttribute(normalen, 3));
  vorm.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return vorm;
}

/** Straten, stoepen, groen en water rond het midden: één vorm per soort vloer, plus stoepranden en kademuren. De foto moet er al zijn. */
export async function bouwStraat({ foto, ...vraag }: Straatopzet) {
  const { vloeren, stoeprand, kademuur, inleg } = await berekenStraat(vraag, foto.image as HTMLImageElement | null);
  const verte: Verte = {
    foto: { value: foto }, maat: { value: vraag.straal * 2 }, overgang: { value: new THREE.Vector2(...OVERGANG_M) },
  };
  const buiten: Vloerwens = { buiten: true, verte };
  const groep = new THREE.Group();
  const leg = (vorm: THREE.BufferGeometry, materiaal: THREE.Material) => {
    const vlak = new THREE.Mesh(vorm, materiaal);
    vlak.receiveShadow = true;
    groep.add(vlak);
  };
  for (const [soort, vorm] of vloeren) {
    leg(vloerGeometrie(vorm), vloermateriaal(soort, { ...buiten, plek: 'richting' }));
  }
  leg(randGeometrie(stoeprand), vloermateriaal('stoeprand', { ...buiten, plek: 'uv' }));
  leg(randGeometrie(kademuur), vloermateriaal('klinkerHalfsteens', { ...buiten, plek: 'uv' }));
  for (const [soort, vorm] of inleg) {
    leg(randGeometrie(vorm), vloermateriaal(soort === 'boomspiegel' ? 'beplanting' : soort, { ...buiten, plek: 'uv' }));
  }

  return {
    groep,
    opruimen() {
      for (const vlak of groep.children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) {
        vlak.geometry.dispose();
        vlak.material.dispose();
      }
      groep.clear();
    },
  };
}
