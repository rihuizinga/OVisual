import * as THREE from 'three';
import { filmischeSfeer } from '@/lib/3d/licht/sfeer';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { maakReis } from './hulp/reis';

/** De stap van de klok als je hem met de hand doorspoelt. */
const SPOEL_S = 0.1;

/**
 * Meereizen: /proef.html?stuk=meereis&spoor=1&over=60
 * Je stapt in Delft in, rijdt mee en komt aan op het volgende station. De klok begint `over` seconden voor de eerstvolgende trein op dat
 * spoor. `reis.spoel(sec)` in de console spoelt door.
 */
export async function toon(canvas: HTMLCanvasElement) {
  const vraag = new URLSearchParams(location.search);
  let [vorige, volg] = [performance.now(), true];
  const toneel = maakToneel(canvas, {
    beweegt: () => !vraag.has('stil'),
    bijBeeld() {
      const nu = performance.now();
      if (!vraag.has('stil')) reis.stap(Math.min(1, (nu - vorige) / 1000));
      vorige = nu;
      if (!volg || !reis.ik()) return;
      const { x, y, z, hoek, gebaar } = reis.ik().houding();
      toneel.camera.position.set(x, y + (gebaar === 'zitten' ? 1.2 : 1.6), z);
      toneel.belicht(toneel.camera.position);
      toneel.camera.lookAt(x + Math.sin(hoek + kijkOpzij) * 5, y + 1.35, z - Math.cos(hoek + kijkOpzij) * 5);
    },
  });
  let kijkOpzij = 0;
  const reis = maakReis(toneel, vraag.get('spoor') ?? '1');
  toneel.camera.near = 0.05;
  toneel.camera.updateProjectionMatrix();
  toneel.zetOndergronds(true);
  const sfeer = filmischeSfeer({ hoogte: 18, azimut: 215 }, null);
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  await reis.start(vraag.get('code') ?? 'DT', Number(vraag.get('over') ?? 60));
  Object.assign(window, {
    toneel, THREE,
    reis: {
      ...reis,
      spoel(sec: number) {
        for (let s = 0; s < sec; s += SPOEL_S) reis.stap(SPOEL_S);
        toneel.vraagBeeld();
      },
      kijkOpzij(hoek: number) {
        kijkOpzij = hoek;
        volg = true;
        toneel.vraagBeeld();
      },
      kijk(van: [number, number, number], naar: [number, number, number]) {
        volg = false;
        toneel.kijk(new THREE.Vector3(...van), new THREE.Vector3(...naar));
      },
    },
  });
}
