import * as THREE from 'three';
import type { Punt } from '../../../../spoor/spoorpad';
import { BALIE, BANKEN, BLADEN, KASTEN, KOLOMMEN, LANGE_TAFEL, PLANTEN, POTEN, RONDE_TAFELS, RUGGEN, STUDIE, STOELEN } from './meubels';
import { HAL_Y, naarPlan, rond } from './plan';

/** 80 meter in de assen van de hal. R is contactschaduw, G is plafondlicht, B is werklicht. */
const MAAT = 512;
const SCHAAL = MAAT / 80;

function vlek(data: Uint8Array, kanaal: number, [u, v]: Punt, breed: number, diep: number, sterkte: number) {
  const x = (u + 40) * SCHAAL - 0.5;
  const z = (v + 40) * SCHAAL - 0.5;
  const [b, d] = [breed * SCHAAL, diep * SCHAAL];
  for (let j = Math.max(0, Math.floor(z - d)); j <= Math.min(MAAT - 1, z + d); j++) {
    for (let i = Math.max(0, Math.floor(x - b)); i <= Math.min(MAAT - 1, x + b); i++) {
      const t = Math.max(0, 1 - ((i - x) / b) ** 2 - ((j - z) / d) ** 2);
      const n = (j * MAAT + i) * 4 + kanaal;
      data[n] = Math.max(data[n]!, Math.round(255 * sterkte * t * t));
    }
  }
}

/** Eenmalig bij binnenkomst. Geen losse dynamische lichtbronnen per kolom of tafel. */
export function maakLichtkaart() {
  const data = new Uint8Array(MAAT * MAAT * 4);
  const voet = (p: Punt) => vlek(data, 0, p, 0.96, 0.96, 0.84);
  for (const p of KOLOMMEN) {
    voet(p);
    vlek(data, 1, p, 4.3, 4.3, 1);
  }
  for (const { onder, r } of POTEN) voet(naarPlan(rond(onder, r + 0.6)));
  for (const p of PLANTEN) voet(p);
  for (const { x, y, z } of STOELEN) if (y === HAL_Y) vlek(data, 0, naarPlan([x, z]), 0.64, 0.64, 0.56);
  for (const p of RONDE_TAFELS) {
    vlek(data, 0, p, 1.36, 1.36, 0.66);
    vlek(data, 2, p, 2.8, 2.8, 0.88);
  }
  const { u, v } = LANGE_TAFEL;
  for (let i = -2; i <= 2; i++) {
    vlek(data, 0, [u + i, v], 1.3, 1.18, 0.7);
    vlek(data, 2, [u + i, v], 2.4, 2.1, 0.92);
  }
  for (const tafel of STUDIE) {
    for (const i of [-0.56, 0.56]) {
      vlek(data, 0, [tafel.u + i, tafel.v], 1.3, 1.25, 0.68);
      vlek(data, 2, [tafel.u + i, tafel.v], 2.2, 1.85, 0.88);
    }
  }
  for (const x of BANKEN) {
    for (const rug of RUGGEN) {
      for (let i = -2; i <= 2; i++) vlek(data, 0, [x + i, rug], 1.2, 1.4, 0.82);
    }
    for (const kant of [-1, 1]) vlek(data, 2, [x + kant * 1.1, BLADEN[1]!], 1.5, 1.45, 1);
  }
  for (const rij of KASTEN) {
    for (let x = rij.van; x <= rij.tot; x += 0.4) vlek(data, 0, [x, rij.v], 0.76, 1.05, 0.88);
  }
  for (let h = BALIE.hoek[0]; h <= BALIE.hoek[1]; h += 5) {
    const a = h * Math.PI / 180;
    vlek(data, 0, [BALIE.u + 2.8 * Math.sin(a), BALIE.v - 2.8 * Math.cos(a)], 1.0, 1.0, 0.86);
  }
  const kaart = new THREE.DataTexture(data, MAAT, MAAT);
  kaart.magFilter = kaart.minFilter = THREE.LinearFilter;
  kaart.needsUpdate = true;
  return kaart;
}
