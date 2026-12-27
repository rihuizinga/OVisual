import * as THREE from 'three';
import { nederlandseTijd } from '@/lib/nederlandseTijd';
import type { Indeling } from '../indeling/typen';
import { klokplek } from '../vorm/grill/wandklok';

/** Hoe ver de wijzers rechtsom staan, in radialen vanaf twaalf uur, voor een tijd als "09:05". */
export function wijzerstand(tijd: string) {
  const [uur, minuut] = tijd.split(':').map(Number) as [number, number];
  return { klein: (((uur % 12) + minuut / 60) / 12) * Math.PI * 2, groot: (minuut / 60) * Math.PI * 2 };
}

const KLEUR = new THREE.Color('#1d1f22');

/** De wijzers van de grote wandklok; één vorm, die alleen elke minuut opnieuw wordt gezet. */
export function maakWijzers(indeling: Indeling) {
  const plek = klokplek(indeling);
  if (!plek) return null;
  const { x, y, z, straal } = plek;
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: KLEUR }), 2);
  mesh.position.set(x, y, z + 0.012);
  mesh.frustumCulled = false;
  const stand = new THREE.Object3D();
  function zet(nr: number, hoek: number, lang: number, dik: number) {
    stand.position.set(Math.sin(hoek) * lang * 0.42, Math.cos(hoek) * lang * 0.42, nr * 0.003);
    stand.rotation.z = -hoek;
    stand.scale.set(dik, lang, 1);
    stand.updateMatrix();
    mesh.setMatrixAt(nr, stand.matrix);
  }
  let minuut = -1;
  return {
    mesh,
    ververs(nu = Date.now()) {
      const welke = Math.floor(nu / 60_000);
      if (welke === minuut) return;
      minuut = welke;
      const { klein, groot } = wijzerstand(nederlandseTijd(new Date(nu)).tijd);
      zet(0, klein, straal * 0.55, 0.035);
      zet(1, groot, straal * 0.8, 0.024);
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
