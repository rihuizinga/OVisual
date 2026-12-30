import * as THREE from 'three';
import type { Plaats } from '../typen';

/** Zo hoog zweeft de punt boven de grond, en zo groot is de speld. */
const [BOVEN_M, BOL_M] = [2.3, 0.42];
/** Verder weg groeit hij mee, zodat je hem blijft zien. */
const [GROEI_VANAF_M, GROOTST] = [25, 5];
const [DEIN_M, DEIN_S] = [0.18, 2.2];
const [BLAUW, WIT] = ['#1f6bff', '#ffffff'];

/** Een blauwe speld met een witte stip, die boven je doel zweeft. */
export function maakSpeld(rustig: boolean) {
  const lak = [BLAUW, WIT].map((color) => new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  const vormen = [
    new THREE.SphereGeometry(BOL_M, 20, 14).translate(0, BOL_M * 2.1, 0),
    new THREE.ConeGeometry(BOL_M * 0.86, BOL_M * 1.75, 20).rotateX(Math.PI).translate(0, BOL_M * 0.875, 0),
    new THREE.SphereGeometry(BOL_M * 0.45, 14, 10).translate(0, BOL_M * 2.1, BOL_M * 0.72),
  ];
  const groep = new THREE.Group().add(...vormen.map((vorm, i) => new THREE.Mesh(vorm, lak[i === 2 ? 1 : 0])));
  groep.name = 'speld';
  groep.visible = false;
  let tijd = 0;
  return {
    groep,
    /** Null haalt hem weg. */
    ververs(sec: number, plek: Plaats | null, ik: Plaats) {
      groep.visible = plek !== null;
      if (!plek) return;
      tijd += sec;
      const meters = Math.hypot(plek.x - ik.x, plek.z - ik.z);
      const dein = rustig ? 0 : Math.sin((tijd / DEIN_S) * Math.PI * 2) * DEIN_M;
      groep.scale.setScalar(Math.min(GROOTST, Math.max(1, meters / GROEI_VANAF_M)));
      groep.position.set(plek.x, plek.y + BOVEN_M + dein, plek.z);
      // De stip kijkt altijd naar jou.
      groep.rotation.y = Math.atan2(ik.x - plek.x, ik.z - plek.z);
    },
    opruimen() {
      groep.removeFromParent();
      for (const ding of [...vormen, ...lak]) ding.dispose();
    },
  };
}
