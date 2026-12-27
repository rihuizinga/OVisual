import * as THREE from 'three';
import { maakToeval } from '@/lib/3d/mensen/bezetting';
import { maakPlankwerk, type Plankstap } from '@/lib/3d/personage/beweging/plank/plankwerk';
import { serviceUiterlijk } from '@/lib/3d/personage/werkkleding';
import { toonRij, type Rol } from '../hulp/rij';

const VLOER_M = 0.19;

/** Een stuk trein met een open deur, waarvan de vloer hoger ligt dan het perron. */
function bak(): THREE.Group {
  const groep = new THREE.Group();
  const deel = (maat: [number, number, number], plek: [number, number, number], kleur: string) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...maat), new THREE.MeshStandardMaterial({ color: kleur }));
    mesh.position.set(...plek);
    groep.add(mesh);
  };
  deel([6, VLOER_M, 1.5], [0, VLOER_M / 2, -0.75], '#4a4d52');
  deel([2.3, 2.6, 0.08], [-1.85, 1.3, -0.04], '#e8b400');
  deel([2.3, 2.6, 0.08], [1.85, 1.3, -0.04], '#e8b400');
  return groep;
}

/** /proef.html: een medewerker met een loopplank bij een hoge treindeur. In de console: `ga(seconden, nodig)`. */
export function toon(canvas: HTMLCanvasElement) {
  const toeval = maakToeval(Number(new URLSearchParams(location.search).get('stel') ?? 5) * 7919);
  const werk = maakPlankwerk({
    deur: { x: 0, y: 0, z: 0, hoek: 0 }, stijging: VLOER_M,
  });
  const waar = { ...werk.werkplek, x: werk.werkplek.x + 3, snelheid: 1.2 };
  const rol: Rol[] = [[serviceUiterlijk(toeval), werk.volg(0, { doet: 'draagt', waar })]];
  /** Loopt aan en weer weg, en doet daartussen wat nodig is. */
  const kies = (nodig: boolean): Plankstap => {
    if (nodig) return waar.x > werk.werkplek.x + 0.2 ? 'draagt' : werk.ligt ? 'wacht' : 'legt';
    return werk.deel > 0 ? 'haalt' : 'draagt';
  };
  const stap = (sec: number, nodig: boolean) => {
    const doet = kies(nodig);
    if (doet === 'draagt') Object.assign(waar, { x: waar.x + (nodig ? -1.2 : 1.2) * sec, hoek: nodig ? -Math.PI / 2 : Math.PI / 2 });
    figuren.zet(0, werk.volg(sec, { doet, waar, klant: { x: 0, y: 0, z: 3.4 } }), sec);
  };
  const figuren = toonRij(canvas, rol);
  figuren.groep.parent!.add(bak(), werk.groep);
  Object.assign(window, {
    werk,
    ga(sec: number, nodig = true) {
      for (let t = 0; t < sec; t += 1 / 60) stap(1 / 60, nodig);
      return werk.deel;
    },
  });
}
