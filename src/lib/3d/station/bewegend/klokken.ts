import * as THREE from 'three';
import { klok } from '@/lib/nederlandseTijd';
import { tekenWijzerplaat } from '../../borden/tekenVertrekscherm';
import { STAAL } from '../onderdelen/verven';
import { stang } from '../basis/vormen';
import type { Bouwplaats, Laag } from '../basis/bouwplaats';

/** Lengte, dikte, afstand voor de plaat en kleur van de drie wijzers. */
const WIJZERS = [
  [0.17, 0.034, 0.008, '#0d1a4a'],
  [0.255, 0.024, 0.012, '#0d1a4a'],
  [0.25, 0.009, 0.016, '#c8222d'],
] as const;

interface Plaat {
  matrix: THREE.Matrix4;
}

/** Stationsklokken met echte tijd. Alle wijzers samen zijn één tekenopdracht per laag. */
export function maakKlokken(plaats: Bouwplaats) {
  const platen: Record<Laag, Plaat[]> = { boven: [], onder: [] };
  return {
    /** Tweezijdige hangklok; `y` is het midden. */
    hang(laag: Laag, [v, y, u]: readonly [number, number, number], graden: number, tot = y + 0.6) {
      plaats.laag = laag;
      plaats.lak(stang([v, y + 0.4, u], [v, tot, u], 0.02, STAAL, 6));
      plaats.plaats('klokkast', v, y, u, graden);
      const plaat = plaats.borden.beeld('wijzerplaat', 192, 192, (stift) => tekenWijzerplaat(stift, 192));
      for (const kant of [0, 180]) {
        const hoek = THREE.MathUtils.degToRad(graden + kant);
        const [x, z] = [v + Math.sin(hoek) * 0.103, u - Math.cos(hoek) * 0.103];
        plaats.borden.hang(laag, plaat, [0.7, 0.7], { x, y, z, graden: graden + kant });
        platen[laag].push({ matrix: new THREE.Matrix4().makeRotationY(Math.PI - hoek).setPosition(x, y, z) });
      }
    },
    bouw() {
      for (const laag of ['boven', 'onder'] as const) if (platen[laag].length > 0) bouwWijzers(plaats, laag, platen[laag]);
    },
  };
}

function bouwWijzers(plaats: Bouwplaats, laag: Laag, platen: Plaat[]) {
  const vorm = new THREE.BoxGeometry(1, 1, 0.004).translate(0, 0.36, 0);
  const reeks = new THREE.InstancedMesh(
    vorm,
    new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0.02 }),
    platen.length * 3,
  );
  reeks.frustumCulled = false;
  platen.forEach((_, i) => WIJZERS.forEach(([, , , kleur], k) => reeks.setColorAt(i * 3 + k, new THREE.Color(kleur))));
  const [heel, wijzer] = [new THREE.Matrix4(), new THREE.Matrix4()];
  let laatste = -1;
  plaats.bewegers.push({
    laag,
    groep: reeks,
    vanBuiten: 24,
    ververs() {
      const nu = new Date();
      const seconde = nu.getSeconds();
      if (seconde === laatste) return;
      laatste = seconde;
      const [uur, minuut] = klok(nu.toISOString()).split(':').map(Number) as [number, number];
      // De secondewijzer wacht boven tot de minuut verspringt, zoals bij de echte stationsklok.
      const delen = [((uur % 12) + minuut / 60) / 12, minuut / 60, Math.min(1, seconde / 58)];
      platen.forEach(({ matrix }, i) =>
        WIJZERS.forEach(([lengte, dikte, voor], k) => {
          wijzer
            .makeRotationZ(-delen[k]! * Math.PI * 2)
            .scale(new THREE.Vector3(dikte, lengte, 1))
            .setPosition(0, 0, voor);
          reeks.setMatrixAt(i * 3 + k, heel.multiplyMatrices(matrix, wijzer));
        }),
      );
      reeks.instanceMatrix.needsUpdate = true;
    },
  });
}

export type Klokken = ReturnType<typeof maakKlokken>;
