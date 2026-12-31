import * as THREE from 'three';
import type { Punt } from '../../../../spoor/spoorpad';
import type { Plaats } from '../../../../wereld/typen';
import { Maaksel } from '../maaksel';
import { TRAP } from '../maten';
import { DEUR, HAL_Y } from './plan';

const [a, b] = TRAP.deur;
const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
const lengte = Math.hypot(dx, dz);
const breed = lengte * (DEUR[1] - DEUR[0]) / 2;
const midden = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const;
const hoog = 2.56;

/** De sensor ziet de speler aan beide kanten. Houd de deuropening vrij, ook bij een grote tijdstap. */
export function deurstand(afstand: number, vorige: number, sec: number, rustig: boolean): number {
  if (afstand < 1.65) return 1;
  if (afstand < 4.2) return rustig ? 1 : Math.min(1, vorige + sec / 0.55);
  if (afstand < 5) return vorige;
  return rustig ? 0 : Math.max(0, vorige - sec / 0.85);
}

function maakVleugel() {
  const maak = new Maaksel();
  const rand = { kleur: '#273035' };
  const helft = breed / 2;
  for (const x of [-helft + 0.025, helft - 0.025]) maak.staaf([x, 0, 0], [x, hoog, 0], 0.05, rand);
  for (const y of [0.07, hoog - 0.03]) maak.staaf([-helft, y, 0], [helft, y, 0], y < 1 ? 0.14 : 0.06, rand);
  for (let i = 0; i < 7; i++) {
    const x = breed * ((i + 0.5) / 7 - 0.5);
    maak.staaf([x, 1.32, 0], [x, 1.37, 0], 0.05, { kleur: '#eef2ee' });
  }
  return maak.bouw();
}

export function maakSchuifdeur([x, z]: Punt, rustig: boolean) {
  const groep = new THREE.Group();
  groep.rotation.y = Math.atan2(-dz, dx);
  groep.position.set(x + midden[0], HAL_Y + 0.018, z + midden[1]);
  groep.translateZ(0.13);
  const lijst = maakVleugel();
  const staal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, side: THREE.DoubleSide });
  const ruit = new THREE.PlaneGeometry(breed - 0.05, hoog - 0.1);
  const glas = new THREE.MeshStandardMaterial({
    color: '#294958', roughness: 0.18, transparent: true, opacity: 0.65, depthWrite: false, side: THREE.DoubleSide,
  });
  const delen = [-1, 1].map((kant) => {
    const vleugel = new THREE.Mesh(lijst, staal);
    const venster = new THREE.Mesh(ruit, glas);
    venster.position.y = hoog / 2;
    vleugel.add(venster);
    vleugel.position.x = kant * breed / 2;
    groep.add(vleugel);
    return { kant, vleugel };
  });
  let open = 0;
  return {
    groep,
    ververs(sec: number, ik: Plaats) {
      const afstand = Math.hypot(ik.x - groep.position.x, ik.z - groep.position.z);
      groep.visible = afstand < 95;
      const stand = deurstand(Math.abs(ik.y - HAL_Y) < 1.6 ? afstand : Infinity, open, sec, rustig);
      if (stand === open) return;
      open = stand;
      const schuif = open * open * (3 - 2 * open) * (breed + 0.045);
      for (const { kant, vleugel } of delen) vleugel.position.x = kant * (breed / 2 + schuif);
    },
    opruimen() {
      for (const deel of [lijst, staal, ruit, glas]) deel.dispose();
    },
  };
}
