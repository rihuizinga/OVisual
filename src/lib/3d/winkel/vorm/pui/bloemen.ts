import * as THREE from 'three';
import type { Pui } from '../../indeling/typen';
import { kleur, type Bouwer } from '../bouwer';
import type { Werk } from '../koeling';

const [EMMER, GROEN, REK] = [kleur('#2b2f31'), kleur('#4f7f3a'), kleur('#1b1d1f')];
/** Een bosje heeft één kleur, met een tweede ertussen. */
const BOSJES = [
  ['#d7263d', '#f7b2bd'], ['#f6c945', '#f28c1b'], ['#f4f1ea', '#f191b5'], ['#8e4bb0', '#c9a5e0'],
  ['#f28c1b', '#d7263d'], ['#f191b5', '#ffffff'], ['#f6d743', '#ffffff'], ['#c2185b', '#f6c945'],
] as const;
const [TREDEN, PER_TREDE] = [3, 4];

/** Een emmer met een bos bloemen. */
function emmer(bouw: Bouwer, [x, y, z]: readonly [number, number, number], nummer: number) {
  bouw.neem(new THREE.CylinderGeometry(0.095, 0.075, 0.2, 10).translate(x, y + 0.1, z), EMMER);
  bouw.neem(new THREE.CylinderGeometry(0.13, 0.05, 0.16, 8).translate(x, y + 0.26, z), GROEN);
  const tinten = BOSJES[nummer % BOSJES.length]!;
  for (let i = 0; i < 7; i++) {
    // In het midden één hoge, de rest er in een kring omheen.
    const [hoek, uit] = [i * 1.047 + nummer, i === 6 ? 0 : 0.085];
    const hoog = y + 0.36 + (i === 6 ? 0.05 : (i % 2) * 0.02);
    const bol = new THREE.IcosahedronGeometry(0.048, 0).translate(x + Math.cos(hoek) * uit, hoog, z + Math.sin(hoek) * uit);
    bouw.neem(bol, kleur(tinten[i % 3 === 2 ? 1 : 0]));
  }
}

/** Trapje met emmers vol bosjes, met de laagste vooraan. */
export function bouwBloemen({ bouw }: Werk, { x, z, breed, diep }: NonNullable<Pui['bloemen']>) {
  bouw.zet(x, 0, z);
  const trede = diep / TREDEN;
  for (let rij = 0; rij < TREDEN; rij++) {
    const [y, voor] = [0.08 + rij * 0.2, diep / 2 - (rij + 0.5) * trede];
    bouw.doos({ op: [0, 0, voor], maat: [breed, y, trede], kleur: REK, zonder: ['onder'] });
    for (let i = 0; i < PER_TREDE; i++) emmer(bouw, [((i + 0.5) / PER_TREDE - 0.5) * breed, y, voor], rij * 3 + i);
  }
}
