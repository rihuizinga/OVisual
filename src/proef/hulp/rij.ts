import * as THREE from 'three';
import { filmischeSfeer } from '@/lib/3d/licht/sfeer';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import type { Personagehouding } from '@/lib/3d/personage/beweging/beweger';
import { maakPersonages } from '@/lib/3d/personage/personages';
import type { Uiterlijk } from '@/lib/3d/personage/uiterlijk';

export type Rol = [Uiterlijk, Partial<Personagehouding>];
type Toneel = ReturnType<typeof maakToneel>;

function richtIn(toneel: Toneel, groep: THREE.Group) {
  const vloer = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#a39d92', roughness: 0.95 }),
  );
  vloer.receiveShadow = true;
  toneel.scene.add(vloer, groep);
  const sfeer = filmischeSfeer({ hoogte: 24, azimut: 215 }, null);
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  toneel.belicht(new THREE.Vector3());
  toneel.bediening.minDistance = 0.3;
  toneel.zetOndergronds(true);
}

/** Zet mensen naast elkaar met hun gezicht naar de camera. In de console: `doe(wie, houding)` en `proef(wie, van, naar, sec)`. */
export function toonRij(canvas: HTMLCanvasElement, rol: Rol[], afstand = 1.25) {
  const figuren = maakPersonages(rol.map(([u]) => u));
  const plek = (i: number) => (i - Math.floor((rol.length - 1) / 2) + 1.5) * afstand;
  const stil = new URLSearchParams(location.search).has('stil');
  const stap = (sec: number) =>
    rol.forEach(([, doet], i) => {
      const y = doet.gebaar === 'vliegen' ? 0.5 : 0;
      figuren.zet(i, { x: plek(i), y, z: 0, hoek: Math.PI, snelheid: 0, gebaar: 'staan', ...doet }, sec);
    });
  let vorige = performance.now();
  const toneel = maakToneel(canvas, {
    beweegt: () => !stil,
    bijBeeld() {
      const nu = performance.now();
      if (!stil) stap(Math.min(0.1, (nu - vorige) / 1000));
      vorige = nu;
      figuren.klaar(toneel.camera.position);
    },
  });
  richtIn(toneel, figuren.groep);
  for (let i = 0; i < 40; i++) stap(0.05);
  toneel.kijk(new THREE.Vector3(0, 1.9, 12), new THREE.Vector3(0, 0.95, 0));
  Object.assign(window, {
    doe: (wie: number, houding: Partial<Personagehouding>) => {
      rol[wie]![1] = houding;
    },
    /** Camera op een vrije plek in de wereld. */
    kijk: (van: [number, number, number], naar: [number, number, number]) => {
      figuren.klaar(new THREE.Vector3(...naar));
      toneel.camera.near = 0.05;
      toneel.camera.updateProjectionMatrix();
      toneel.kijk(new THREE.Vector3(...van), new THREE.Vector3(...naar));
    },
    /** Camera op een plek ten opzichte van persoon `wie`, en de tijd met de hand vooruit. */
    proef: (wie: number, van: [number, number, number], naar: number, sec = 0) => {
      const x = plek(wie);
      for (let t = 0; t < sec; t += 0.02) stap(0.02);
      figuren.klaar(new THREE.Vector3(x, 1, 0));
      toneel.camera.near = 0.05;
      toneel.camera.updateProjectionMatrix();
      toneel.kijk(new THREE.Vector3(x + van[0], van[1], van[2]), new THREE.Vector3(x, naar, 0));
      return toneel.renderer.info.render.calls;
    },
  });
  return figuren;
}
