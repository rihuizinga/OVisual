import * as THREE from 'three';
import { maakToeval } from '@/lib/3d/mensen/bezetting';
import type { Personagehouding } from '@/lib/3d/personage/beweging/beweger';
import { willekeurigUiterlijk } from '@/lib/3d/personage/willekeurig';
import { toonRij, type Rol } from '../hulp/rij';

/** Zoals de trappen in Delft: optrede ruim 17 centimeter. */
const [HOOG, DIEP, AANTAL] = [0.172, 0.29, 14];
const BREED = 2.4;

const blad = (_x: number, z: number) => Math.min(AANTAL, Math.max(0, Math.floor(-z / DIEP + 1e-9))) * HOOG;
const lijn = (z: number) => Math.min(AANTAL, Math.max(0, -z / DIEP)) * HOOG;

function trap() {
  const groep = new THREE.Group();
  const stof = new THREE.MeshStandardMaterial({ color: '#c2bfb7', roughness: 0.5 });
  for (let k = 0; k < AANTAL; k++) {
    const trede = new THREE.Mesh(new THREE.BoxGeometry(BREED, HOOG, DIEP * (AANTAL - k) + 2), stof);
    trede.position.set(0, (k + 0.5) * HOOG, -((AANTAL + k + 2) * DIEP + 2) / 2);
    trede.castShadow = trede.receiveShadow = true;
    groep.add(trede);
  }
  return groep;
}

/** Drie mensen op de trap: omhoog, omlaag en stil. In de console: `ga(seconden)`. */
export function toon(canvas: HTMLCanvasElement) {
  const toeval = maakToeval(Number(new URLSearchParams(location.search).get('stel') ?? 5) * 7919);
  const op = { hoogte: blad, optrede: HOOG, aantrede: DIEP };
  const rol = [0.6, -0.65, 0].map((snelheid, i): Rol => {
    const z = [1, -AANTAL * DIEP - 1, -1.25][i]!;
    const houding: Partial<Personagehouding> = { x: (i - 1) * 0.75, z, y: lijn(z), hoek: snelheid < 0 ? Math.PI : 0, trap: op };
    return [willekeurigUiterlijk(toeval), { ...houding, snelheid: Math.abs(snelheid), gebaar: snelheid ? 'lopen' : 'staan' }];
  });
  const figuren = toonRij(canvas, rol, 1);
  figuren.groep.add(trap());
  const klok = (sec: number) => {
    for (const [, h] of rol) {
      h.z! += (h.hoek ? 1 : -1) * h.snelheid! * sec;
      h.y = lijn(h.z!);
    }
  };
  Object.assign(window, {
    ga(sec: number) {
      for (let t = 0; t < sec; t += 1 / 60) {
        klok(1 / 60);
        rol.forEach(([, h], i) => figuren.zet(i, h as Personagehouding, 1 / 60));
      }
    },
  });
}
