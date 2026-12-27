import * as THREE from 'three';
import { maakToeval } from '@/lib/3d/mensen/bezetting';
import { maakWegwijzer, type Vraag } from '@/lib/3d/personage/beweging/wijzen/wegwijzer';
import { maakBaliewerk } from '@/lib/3d/personage/beweging/zitten/balie';
import { reisinformatieUiterlijk, serviceUiterlijk } from '@/lib/3d/personage/werkkleding';
import type { Plaats } from '@/lib/3d/wereld/typen';
import { toonRij, type Rol } from '../hulp/rij';

const BLAD = 0.74;
const SCHERM: Plaats = { x: 0.42, y: BLAD + 0.3, z: 0.62 };

function meubels(): THREE.Group {
  const groep = new THREE.Group();
  const stuk = (maat: [number, number, number], plek: [number, number, number], kleur: string, draai = 0) => {
    const vorm = new THREE.Mesh(new THREE.BoxGeometry(...maat), new THREE.MeshStandardMaterial({ color: kleur, roughness: 0.7 }));
    vorm.position.set(...plek);
    vorm.rotation.y = draai;
    vorm.castShadow = vorm.receiveShadow = true;
    groep.add(vorm);
  };
  stuk([1.6, 0.03, 0.6], [0, BLAD - 0.015, 0.58], '#b99a70');
  stuk([0.42, 0.015, 0.13], [0, BLAD + 0.0075, 0.44], '#2b2d31');
  stuk([0.46, 0.05, 0.44], [0, 0.435, -0.02], '#3d4c5a');
  stuk([0.5, 0.3, 0.02], [SCHERM.x, SCHERM.y, SCHERM.z + 0.02], '#1d2b45', 0.5);
  return groep;
}

/** Een medewerker achter de infobalie en twee ervoor. In de console: `ga(seconden, { bezoek, praat }, wijst)`. */
export function toon(canvas: HTMLCanvasElement) {
  const toeval = maakToeval(Number(new URLSearchParams(location.search).get('stel') ?? 5) * 7919);
  const achter = maakBaliewerk({ x: 0, y: 0, z: 0, hoek: Math.PI, blad: BLAD }, 3);
  const voor = [-1.6, 1.9].map((x) => maakWegwijzer({ x, y: 0, z: 1.2, hoek: Math.PI }));
  const ver: Plaats[] = [{ x: -9, y: 1.6, z: 6 }, { x: 12, y: 3, z: 2 }];
  const uiterlijken = [reisinformatieUiterlijk(toeval), serviceUiterlijk(toeval), reisinformatieUiterlijk(toeval)];
  const rol: Rol[] = [achter, ...voor].map((w, i) => [uiterlijken[i]!, w.volg(0)]);
  const figuren = toonRij(canvas, rol);
  figuren.groep.parent!.add(meubels());
  Object.assign(window, {
    ga(sec: number, vraag: Vraag = {}, wijst = false) {
      for (let t = 0; t < sec; t += 1 / 60) {
        figuren.zet(0, achter.volg(1 / 60, { ...vraag, wijst: wijst ? SCHERM : null }), 1 / 60);
        voor.forEach((w, i) => figuren.zet(i + 1, w.volg(1 / 60, { ...vraag, wijst: wijst ? ver[i]! : null }), 1 / 60));
      }
    },
  });
}
