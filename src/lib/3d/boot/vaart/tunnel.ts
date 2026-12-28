import * as THREE from 'three';
import { boogOnder } from '../../omgeving/straat/bruggen';
import type { Punt } from '../../spoor/spoorpad';
import { WATER_Y } from './route';

/** De gracht onder de Boterbrug, van opening tot opening, in meters vanaf het midden van `rondje.json`. */
export const BOTERBRUG: { van: Punt; tot: Punt; breed: number } = { van: [94.25, -502.78], tot: [22.89, -464.17], breed: 3.42 };
/** De bruggen op de kaart hebben zelf al een stuk gewelf; daar sluiten we op aan. */
const BEGIN_M = 0.3;
const [STUKJES, LAMP_M, LAMP_DEEL] = [18, 9, 0.12] as const;

/** Het gewelf waar je onderdoor vaart. Zonder dit zie je onder de straat door naar buiten. */
export function bouwTunnel([dx, dz]: Punt) {
  const { van, tot, breed } = BOTERBRUG;
  const lengte = Math.hypot(tot[0] - van[0], tot[1] - van[1]) - 2 * BEGIN_M;
  const boog = Array.from({ length: STUKJES + 1 }, (_, i) => {
    const s = (breed * (1 - Math.cos((i * Math.PI) / STUKJES))) / 2;
    return new THREE.Vector2(s - breed / 2, boogOnder(s, breed, WATER_Y));
  });
  const [plekken, wijzers]: [number[], number[]] = [[], []];
  boog.forEach(({ x, y }) => plekken.push(x, y, 0, x, y, lengte));
  for (let i = 0; i < STUKJES; i++) wijzers.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
  const vorm = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(plekken, 3)).setIndex(wijzers);
  vorm.computeVertexNormals();
  // Onder de straat komt bijna geen daglicht; de hemel mag er niet op schijnen.
  const steen = new THREE.MeshStandardMaterial({ color: '#5b4032', roughness: 0.95, side: THREE.DoubleSide, envMapIntensity: 0.25 });
  const [lampvorm, gloed] = [new THREE.BoxGeometry(0.02, 0.09, 0.2), new THREE.MeshBasicMaterial({ color: '#ffdf9e' })];
  const aantal = Math.floor(lengte / LAMP_M);
  const lampen = new THREE.InstancedMesh(lampvorm, gloed, aantal);
  for (let i = 0; i < aantal; i++) {
    const s = breed * (i % 2 ? LAMP_DEEL : 1 - LAMP_DEEL);
    lampen.setMatrixAt(i, new THREE.Matrix4().makeTranslation(s - breed / 2, boogOnder(s, breed, WATER_Y) - 0.06, (i + 0.5) * LAMP_M));
  }
  const groep = new THREE.Group().add(new THREE.Mesh(vorm, steen), lampen);
  const [rx, rz] = [(tot[0] - van[0]) / (lengte + 2 * BEGIN_M), (tot[1] - van[1]) / (lengte + 2 * BEGIN_M)];
  groep.position.set(van[0] + dx + rx * BEGIN_M, 0, van[1] + dz + rz * BEGIN_M);
  groep.rotation.y = Math.atan2(rx, rz);
  return { groep, opruimen: () => [vorm, steen, lampvorm, gloed, lampen].forEach((deel) => deel.dispose()) };
}
