import * as THREE from 'three';
import { maakToeval } from '@/lib/3d/mensen/bezetting';
import { maakKraamwerk, type Klant } from '@/lib/3d/personage/beweging/markt/kraamwerk';
import { marktUiterlijk } from '@/lib/3d/personage/werkkleding';
import { toonRij, type Rol } from '../hulp/rij';

const WAREN = ['groente', 'kaas', 'brood', 'stof'] as const;
const KRAAM_M = 4;

function tafels(): THREE.Group {
  const groep = new THREE.Group();
  WAREN.forEach((_, i) => {
    const blad = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.85, 0.75), new THREE.MeshStandardMaterial({ color: '#d8cdb8' }));
    blad.position.set((i - 1.5) * KRAAM_M, 0.425, 0.7);
    const waar = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.02, 0.76), new THREE.MeshStandardMaterial({ color: '#7c9a4a' }));
    waar.position.set((i - 1.5) * KRAAM_M, 1.02, 0.7);
    waar.rotation.x = 0.26;
    groep.add(blad, waar);
  });
  return groep;
}

/** Vier marktkooplui achter hun tafel, of zonder met `kaal`. In de console: `ga(seconden, klant)` en `opRij(camera)`. */
export function toon(canvas: HTMLCanvasElement) {
  const toeval = maakToeval(Number(new URLSearchParams(location.search).get('stel') ?? 5) * 7919);
  const werk = WAREN.map((_, i) => maakKraamwerk({ x: (i - 1.5) * KRAAM_M, y: 0, z: 0, hoek: Math.PI }, i + 1));
  const rol = WAREN.map((waar, i): Rol => [marktUiterlijk(toeval, waar), werk[i]!.volg(0)]);
  const figuren = toonRij(canvas, rol);
  const kaal = new URLSearchParams(location.search).has('kaal');
  if (!kaal) figuren.groep.parent!.add(tafels());
  Object.assign(window, {
    opRij(van: [number, number, number]) {
      for (let t = 0; t < 1; t += 1 / 60) {
        WAREN.forEach((_, i) => figuren.zet(i, { x: (i - 1.5) * 0.95, y: 0, z: 0, hoek: Math.PI, snelheid: 0, gebaar: 'staan' }, 1 / 60));
      }
      (window as unknown as { kijk: (van: number[], naar: number[]) => void }).kijk(van, [0, 0.95, 0]);
    },
    ga(sec: number, klant: Klant = {}) {
      for (let t = 0; t < sec; t += 1 / 60) {
        werk.forEach((w, i) => {
          const x = (i - 1.5) * KRAAM_M;
          const bezoek = klant.bezoek && { ...klant.bezoek, x: klant.bezoek.x + x };
          figuren.zet(i, w.volg(1 / 60, { ...klant, bezoek }), 1 / 60);
        });
      }
    },
  });
}
