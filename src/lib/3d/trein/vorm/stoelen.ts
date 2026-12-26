import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Stoelplek } from '../plan/typen';
import { binnenmateriaal, maakReeks, type Buiging } from './materialen';
import { Bouwer, kleur } from './bouwer';

/** Tot hier zie je stoelen in detail; verderop alleen hun vorm. */
export const DICHTBIJ_M = 25;
/** NS-blauw in de tweede klas, rood in de eerste. */
const BEKLEDING = { 1: new THREE.Color('#6d3239'), 2: new THREE.Color('#3a4765') };
const VOL = kleur('#ffffff');
const DONKER = kleur('#ffffff', 0.62);
const STEUN = kleur('#ffffff', 0.42);
const VOET = kleur('#ffffff', 0.2);

/** Stoel die naar +x kijkt, met de vloer op 0. Kleurt mee met de klasse. */
function mooieStoel(): THREE.BufferGeometry {
  const uit = new Bouwer();
  const rond = (l: number, h: number, b: number, straal: number) => new RoundedBoxGeometry(l, h, b, 1, straal);
  const rug = -0.12;
  uit.neemOver(rond(0.46, 0.13, 0.42, 0.045).translate(0.05, 0.42, 0), VOL);
  uit.neemOver(rond(0.09, 0.62, 0.42, 0.04).rotateZ(rug * -1).translate(-0.19, 0.76, 0), VOL);
  // Zijwangen geven de rug zijn kuip; hoekig, want er staan er honderden.
  for (const kant of [-1, 1]) {
    uit.neemOver(new THREE.BoxGeometry(0.13, 0.5, 0.045).rotateZ(-rug).translate(-0.165, 0.76, kant * 0.19), DONKER);
    uit.neemOver(new THREE.BoxGeometry(0.12, 0.17, 0.045).rotateZ(-rug).translate(-0.205, 1.12, kant * 0.145), STEUN);
    uit.doos([0.03, 0.62, kant * 0.215], [0.34, 0.035, 0.035], VOET);
    uit.doos([-0.12, 0.54, kant * 0.215], [0.04, 0.025, 0.16], VOET);
  }
  uit.neemOver(rond(0.08, 0.2, 0.3, 0.035).rotateZ(-rug).translate(-0.235, 1.12, 0), DONKER);
  uit.doos([-0.252, 0.74, 0], [0.03, 0.4, 0.62], VOET);
  uit.doos([0, 0.33, 0], [0.36, 0.36, 0.05], VOET);
  uit.doos([-0.02, 0.16, 0], [0.12, 0.3, 0.32], VOET);
  return uit.maak();
}

/** Drie dozen: genoeg om vanaf het perron een volle trein te zien. */
function grofStoel(): THREE.BufferGeometry {
  const uit = new Bouwer();
  uit.doos([0.05, 0.4, 0], [0.46, 0.42, 0.16], VOL);
  uit.doos([-0.2, 0.78, 0], [0.11, 0.42, 0.62], VOL);
  uit.doos([-0.235, 1.12, 0], [0.09, 0.3, 0.19], DONKER);
  return uit.maak();
}

/** Alle stoelen van de trein in twee tekenopdrachten: mooi dichtbij, eenvoudig veraf. */
export function maakStoelen(stoelen: readonly Stoelplek[], buiging: Buiging) {
  const dichtbij = maakReeks(mooieStoel(), binnenmateriaal(0.9), stoelen.length, buiging);
  const veraf = maakReeks(grofStoel(), binnenmateriaal(0.9), stoelen.length, buiging);
  const matrix = new THREE.Matrix4();
  const as = new THREE.Vector3(0, 1, 0);

  /** `langs` is waar je staat; null als je te ver weg bent voor detail. */
  function verdeel(langs: number | null) {
    let [a, b] = [0, 0];
    for (const stoel of stoelen) {
      const { kijk, klasse } = stoel;
      const mooi = langs !== null && Math.abs(stoel.langs - langs) < DICHTBIJ_M;
      const [reeks, plek] = mooi ? [dichtbij, a++] : [veraf, b++];
      matrix.makeRotationAxis(as, Math.atan2(-kijk[1], kijk[0])).setPosition(stoel.langs, stoel.hoogte, stoel.opzij);
      reeks.setMatrixAt(plek, matrix);
      reeks.setColorAt(plek, BEKLEDING[klasse]);
    }
    for (const [reeks, aantal] of [[dichtbij, a], [veraf, b]] as const) {
      reeks.count = aantal;
      reeks.visible = aantal > 0;
      reeks.instanceMatrix.needsUpdate = true;
      if (reeks.instanceColor) reeks.instanceColor.needsUpdate = true;
    }
  }
  verdeel(null);
  return { delen: [dichtbij, veraf], verdeel };
}
