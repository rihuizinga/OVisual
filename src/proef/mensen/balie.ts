import * as THREE from 'three';
import { maakToeval } from '@/lib/3d/mensen/bezetting';
import type { Personagehouding } from '@/lib/3d/personage/beweging/beweger';
import { maakBaliewerk, type Baliebezoek } from '@/lib/3d/personage/beweging/zitten/balie';
import { balieUiterlijk } from '@/lib/3d/personage/werkkleding';
import { toonRij, type Rol } from '../hulp/rij';

const [BLAD, TUSSEN] = [0.74, 1.4];

/** Tafel, toetsenbord en stoel, alleen om te zien of iemand er goed achter zit. */
function meubels(x: number): THREE.Group {
  const groep = new THREE.Group();
  const stuk = (maat: [number, number, number], plek: [number, number, number], kleur: string) => {
    const vorm = new THREE.Mesh(new THREE.BoxGeometry(...maat), new THREE.MeshStandardMaterial({ color: kleur, roughness: 0.7 }));
    vorm.position.set(...plek);
    vorm.castShadow = vorm.receiveShadow = true;
    groep.add(vorm);
  };
  stuk([1.2, 0.03, 0.6], [0, BLAD - 0.015, 0.58], '#b99a70');
  stuk([0.42, 0.015, 0.13], [0, BLAD + 0.0075, 0.44], '#2b2d31');
  stuk([0.46, 0.05, 0.44], [0, 0.435, -0.02], '#3d4c5a');
  groep.position.x = x;
  return groep;
}

/** Medewerkers achter een balie. In de console: `ga(seconden, { bezoek, praat })`. */
export function toon(canvas: HTMLCanvasElement) {
  const toeval = maakToeval(Number(new URLSearchParams(location.search).get('stel') ?? 5) * 7919);
  const plekken = [-2, -1, 0, 1, 2].map((i) => i * TUSSEN);
  const werk = plekken.map((x, i) => maakBaliewerk({ x, y: 0, z: 0, hoek: Math.PI, blad: BLAD }, i + 1));
  const rol: Rol[] = werk.map((w) => [balieUiterlijk(toeval), w.volg(0)]);
  const figuren = toonRij(canvas, rol);
  for (const x of plekken) figuren.groep.parent!.add(meubels(x));
  Object.assign(window, {
    ga(sec: number, bezoek?: Baliebezoek) {
      for (let t = 0; t < sec; t += 1 / 60) werk.forEach((w, i) => figuren.zet(i, w.volg(1 / 60, bezoek) as Personagehouding, 1 / 60));
    },
  });
}
