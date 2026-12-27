import * as THREE from 'three';
import type { Punt } from '../../../spoor/spoorpad';
import { ligtIn } from '../../../spoor/wereld';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { doorsnede } from '../../basis/stelsel';
import { tekenvel, type Stift } from '../../basis/tekenvel';
import { verf } from '../../basis/vormen';
import { licht } from '../../onderdelen/verven';
import { HAL, HAL_Y, VIDE } from '../plan';

/** Kleine ronde inbouwlampen, om en om; de afstand is een schatting. */
const [TUSSEN_M, LAMP_R] = [2.4, 0.09];
const [PLEK_R, ZUILPLEK_R] = [1.1, 3];

/** Lampen in de donkere ruimte tussen de lamellen. `begin` is het midden van zo'n ruimte. */
export function lampplekken(begin: number, eind: number): Punt[] {
  const plekken: Punt[] = [];
  for (let rij = 0, u = begin; u < eind; rij++, u = begin + rij * TUSSEN_M) {
    const rand = doorsnede(HAL, u);
    if (!rand) continue;
    for (let v = rand[0] + 1 + (rij % 2) * (TUSSEN_M / 2); v < rand[1] - 0.6; v += TUSSEN_M) plekken.push([v, u]);
  }
  return plekken;
}

function tekenPlek(stift: Stift) {
  const verloop = stift.createRadialGradient(32, 32, 0, 32, 32, 32);
  verloop.addColorStop(0, 'rgba(255,236,204,1)');
  verloop.addColorStop(0.35, 'rgba(255,232,196,0.5)');
  verloop.addColorStop(1, 'rgba(255,228,190,0)');
  stift.fillStyle = verloop;
  stift.fillRect(0, 0, 64, 64);
}

/** Zachte lichtvlekken op de vloer; geen echte lampen, want dat is te zwaar voor een telefoon. */
function lichtvlekken(plaats: Bouwplaats, lampen: readonly Punt[], zuilen: readonly Punt[], opVloer: (plek: Punt) => boolean) {
  const vrij = ([v, u]: Punt, r: number) =>
    [[r, 0], [-r, 0], [0, r], [0, -r], [0, 0]].every(([a, b]) => opVloer([v + a!, u + b!]));
  const plekken = [
    ...lampen.filter((_, i) => i % 2 === 0).map((plek) => ({ plek, r: PLEK_R, kracht: 0.1 })),
    ...zuilen.map((plek) => ({ plek, r: ZUILPLEK_R, kracht: 0.16 })),
  ].filter(({ plek, r }) => vrij(plek, r));
  const stof = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(tekenvel(64, 64, tekenPlek)),
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  });
  const reeks = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), stof, plekken.length);
  const [matrix, kleur] = [new THREE.Matrix4(), new THREE.Color()];
  plekken.forEach(({ plek: [v, u], r, kracht }, i) => {
    reeks.setMatrixAt(i, matrix.makeScale(r, 1, r).setPosition(v, HAL_Y + 0.035, u));
    reeks.setColorAt(i, kleur.setScalar(kracht));
  });
  reeks.renderOrder = 1;
  plaats.los(reeks);
}

type Hoogte = (v: number, u: number) => number;
const inHal = (plek: Punt) => ligtIn(plek, HAL) && !ligtIn(plek, VIDE);

export function hangLampen(
  plaats: Bouwplaats, plekken: readonly Punt[], zuilen: readonly Punt[], hoogte: Hoogte, opVloer: (plek: Punt) => boolean = inHal,
) {
  for (const [v, u] of plekken) {
    const rond = new THREE.CircleGeometry(LAMP_R, 8).rotateX(Math.PI / 2).translate(v, hoogte(v, u) + 0.03, u);
    plaats.lak(verf(rond, licht('#fff0d8', 1)));
  }
  lichtvlekken(plaats, plekken, zuilen, opVloer);
}
