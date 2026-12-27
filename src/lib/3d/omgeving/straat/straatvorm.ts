import * as THREE from 'three';
import { vloermateriaal, type Verte, type Vloerwens } from '../../materiaal';
import type { Randvorm } from './randen';
import type { Straatuitkomst } from './rekenStraat';
import type { Grondvorm } from './typen';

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

/** Eén vlak per soort vloer. Een nieuwe straat krijgt nieuwe vormen, maar houdt zijn materialen: die maken kost veel tijd. */
export function maakStraatvorm(verte: Verte) {
  const groep = new THREE.Group();
  const vlakken = new Map<string, THREE.Mesh<THREE.BufferGeometry, THREE.Material>>();
  const leg = (naam: string, vorm: THREE.BufferGeometry, materiaal: () => THREE.Material) => {
    let vlak = vlakken.get(naam);
    if (!vlak) {
      vlakken.set(naam, (vlak = new THREE.Mesh(vorm, materiaal())));
      vlak.receiveShadow = true;
      groep.add(vlak);
    } else {
      vlak.geometry.dispose();
      vlak.geometry = vorm;
    }
    vlak.visible = true;
  };
  return {
    groep,
    zet({ vloeren, stoeprand, kademuur, hogeKade, inleg }: Straatuitkomst) {
      const buiten: Vloerwens = { buiten: true, verte };
      for (const vlak of vlakken.values()) vlak.visible = false;
      for (const [soort, vorm] of vloeren) {
        leg(soort, vloerGeometrie(vorm), () => vloermateriaal(soort, { ...buiten, plek: 'richting' }));
      }
      const los = [
        ['rand', stoeprand, 'stoeprand'], ['kade', kademuur, 'klinkerHalfsteens'], ['hogeKade', hogeKade, 'kadesteen'],
      ] as const;
      const klein = inleg.map(([soort, vorm]) => [`inleg-${soort}`, vorm, soort === 'boomspiegel' ? 'beplanting' : soort] as const);
      for (const [naam, vorm, steen] of [...los, ...klein]) {
        if (vorm.plekken.length) leg(naam, randGeometrie(vorm), () => vloermateriaal(steen, { ...buiten, plek: 'uv' }));
      }
    },
    opruimen() {
      for (const vlak of vlakken.values()) {
        vlak.geometry.dispose();
        vlak.material.dispose();
      }
      groep.clear();
    },
  };
}
