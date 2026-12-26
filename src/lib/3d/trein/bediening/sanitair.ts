import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { stof, type Bouwer, type Kleur, type Punt3 } from '../vorm/bouwer';
import type { Cabine } from './cabine';

/** Dezelfde materialen voor alles in het toilet, zodat staal, keramiek en kunststof van elkaar verschillen. */
export const STAAL = stof('#7d8286', 1, 0.6);
export const KERAMIEK = stof('#dcdcd8', 0, 0.95);
export const KUNSTSTOF = stof('#c3c6c6', 0, 0.15);
export const RUBBER = stof('#24282c', 0, 0);
const GEEL = stof('#e0bb1c', 0, 0.5);

export const rondeDoos = ([x, y, z]: Punt3, [lang, breed, hoog]: Punt3, straal: number) =>
  new RoundedBoxGeometry(lang, hoog, breed, 3, straal).translate(x, y, z);

/** Ronde staaf van `a` naar `b`, met bolle uiteinden. */
export function staaf(a: Punt3, b: Punt3, straal: number): THREE.BufferGeometry {
  const [van, naar] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const as = naar.clone().sub(van);
  return new THREE.CapsuleGeometry(straal, as.length(), 4, 14)
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), as.normalize()))
    .translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}

/** Draait een vloeiende lijn rond; `rekX` en `rekZ` maken er een ovaal van. */
export function draaivorm(punten: readonly (readonly [number, number])[], [x, y, z]: Punt3, rekX = 1.2, rekZ = 1): THREE.BufferGeometry {
  const lijn = new THREE.SplineCurve(punten.map(([r, h]) => new THREE.Vector2(r, h))).getPoints(punten.length * 3);
  return new THREE.LatheGeometry(lijn.map(({ x: r, y: h }) => new THREE.Vector2(Math.max(0.0005, r), h)), 36)
    .scale(rekX, 1, rekZ).translate(x, y, z);
}

function bouwPot(uit: Bouwer, { pot, plek, tot, ruim, begin }: Cabine) {
  const midden = plek(pot.langs, 0, pot.opzij);
  const tint: Kleur = ruim ? KERAMIEK : STAAL;
  uit.neemOver(draaivorm([[0.13, 0], [0.125, 0.12], [0.145, 0.26], [0.188, 0.36], [0.2, 0.395], [0.185, 0.405]], midden), tint);
  uit.neemOver(draaivorm([[0.185, 0.405], [0.155, 0.39], [0.13, 0.3], [0.08, 0.22], [0.045, 0.16]], midden), tint);
  uit.neemOver(draaivorm([[0.045, 0.165], [0.001, 0.16]], midden), RUBBER);
  // Losse bril, een beetje bol.
  const bril = new THREE.TorusGeometry(0.172, 0.026, 10, 40).rotateX(Math.PI / 2).scale(1.2, 0.5, 1);
  uit.neemOver(bril.translate(midden[0], midden[1] + 0.416, midden[2]), RUBBER);
  uit.neemOver(rondeDoos([tot - 0.07, midden[1] + 0.21, midden[2]], [0.15, 0.42, 0.34], 0.03), tint);
  if (!ruim) return;
  for (const kant of [-1, 1]) {
    const [a, b] = [plek(pot.langs - 0.38, 0.72, pot.opzij + kant * 0.33), plek(tot - begin, 0.72, pot.opzij + kant * 0.33)];
    const laag = ([x, y, z]: Punt3): Punt3 => [x, y - 0.12, z];
    for (const [van, naar] of [[a, b], [laag(a), laag(b)], [a, laag(a)]] as const) uit.neemOver(staaf(van, naar, 0.018), GEEL);
    uit.neemOver(rondeDoos([tot - 0.016, a[1] - 0.06, a[2]], [0.02, 0.09, 0.24], 0.008), STAAL);
  }
}

function bouwWastafel(uit: Bouwer, { was, opWand, ruim, kraan }: Cabine) {
  const tint = ruim ? KERAMIEK : STAAL;
  const rand = opWand(was, 0.87, 0.165);
  const schaal = [[0.04, -0.13], [0.11, -0.12], [0.17, -0.06], [0.19, 0], [0.18, 0.012]] as const;
  uit.neemOver(draaivorm(schaal, rand, 1, 0.86), tint);
  uit.neemOver(draaivorm([[0.18, 0.012], [0.165, 0], [0.145, -0.05], [0.09, -0.092], [0.001, -0.1]], rand, 1, 0.86), tint);
  uit.neemOver(new THREE.CylinderGeometry(0.02, 0.02, 0.006, 16).translate(rand[0], rand[1] - 0.095, rand[2]), RUBBER);
  uit.neemOver(rondeDoos([rand[0], rand[1] - 0.175, rand[2] + 0.1], [0.18, 0.12, 0.11], 0.03), tint);
  const muur = opWand(was, 1.0);
  const voet = new THREE.CylinderGeometry(0.03, 0.03, 0.014, 20).rotateX(Math.PI / 2);
  uit.neemOver(voet.translate(kraan[0], kraan[1], muur[2] - 0.008), STAAL);
  uit.neemOver(staaf([kraan[0], kraan[1], muur[2]], kraan, 0.014), STAAL);
  uit.neemOver(staaf(kraan, [kraan[0], kraan[1] - 0.025, kraan[2]], 0.013), STAAL);
}

/** Zeep, droger, afvalbak en papierhouder: ronde kappen aan de wand. */
function bouwKappen(uit: Bouwer, { zeep, droger, bak, papier }: Cabine) {
  uit.neemOver(rondeDoos([zeep[0], zeep[1] + 0.06, zeep[2]], [0.09, 0.1, 0.2], 0.028), KUNSTSTOF);
  uit.neemOver(staaf([zeep[0], zeep[1] - 0.04, zeep[2] - 0.02], [zeep[0], zeep[1] - 0.05, zeep[2] - 0.02], 0.014), RUBBER);
  uit.neemOver(rondeDoos([droger[0], droger[1] + 0.02, droger[2]], [0.21, 0.15, 0.25], 0.05), STAAL);
  uit.neemOver(rondeDoos([droger[0], droger[1] - 0.105, droger[2] - 0.02], [0.14, 0.06, 0.014], 0.006), RUBBER);
  // Boven een donkere opening; de klep hoort bij de bewegende delen.
  uit.neemOver(rondeDoos(bak, [0.23, 0.16, 0.34], 0.035), STAAL);
  uit.neemOver(rondeDoos([bak[0], bak[1] + 0.166, bak[2]], [0.18, 0.11, 0.014], 0.006), RUBBER);
  const [x, y, z] = papier;
  const kap = new THREE.CylinderGeometry(0.072, 0.072, 0.15, 24, 1, true, 0, Math.PI).rotateZ(Math.PI / 2);
  uit.neemOver(kap.translate(x, y, z), STAAL);
  for (const kant of [-1, 1]) {
    const wang = new THREE.CircleGeometry(0.072, 24, 0, Math.PI).rotateY((kant * Math.PI) / 2);
    uit.neemOver(wang.translate(x + kant * 0.075, y, z), STAAL);
  }
  uit.neemOver(staaf([x - 0.075, y, z], [x + 0.075, y, z], 0.01), STAAL);
}

/** Een natte vloer loopt tegen de wand omhoog en heeft een putje. */
function bouwPlinten(uit: Bouwer, { van, tot, wand, vloer, deur, buiten, begin, ruim, pot }: Cabine) {
  const rand = Math.min(buiten(van - begin, 0.06), buiten(tot - begin, 0.06));
  const plint = (a: Punt3, b: Punt3) => uit.neemOver(staaf(a, b, 0.022), RUBBER);
  const hoog = vloer + 0.03;
  plint([van + 0.02, hoog, rand - 0.012], [tot - 0.02, hoog, rand - 0.012]);
  for (const langs of [van + 0.024, tot - 0.024]) plint([langs, hoog, wand + 0.04], [langs, hoog, rand - 0.02]);
  plint([deur.tot + 0.03, hoog, wand + 0.036], [tot - 0.02, hoog, wand + 0.036]);
  const put: Punt3 = [pot.langs + begin - (ruim ? 0.6 : 0.28), vloer + 0.011, pot.opzij + (ruim ? 0 : 0.18)];
  uit.neemOver(new THREE.CylinderGeometry(0.055, 0.055, 0.005, 24).translate(...(put as [number, number, number])), STAAL);
  for (const dx of [-0.028, 0, 0.028]) uit.doos([put[0] + dx, put[1] + 0.004, put[2]], [0.009, 0.07, 0.002], RUBBER);
}

/** Kozijn om de deuropening, en de kast erboven waar de deur aan hangt. */
function bouwKozijn(uit: Bouwer, { deur, wand, vloer, tot }: Cabine, hoog: number) {
  for (const langs of [deur.van + 0.01, deur.tot - 0.01]) uit.doos([langs, vloer + hoog / 2, wand], [0.022, 0.058, hoog], STAAL);
  uit.doos([(deur.van + deur.tot) / 2, vloer + hoog - 0.011, wand], [deur.breed, 0.058, 0.022], STAAL);
  const [a, b] = [deur.van - 0.05, Math.min(tot, deur.tot + (deur.vouwt ? 0.02 : deur.breed))];
  uit.neemOver(rondeDoos([(a + b) / 2, vloer + hoog + 0.1, wand - 0.052], [b - a, 0.056, 0.13], 0.012), KUNSTSTOF);
}

/** Vaste spullen in het toilet; alleen dichtbij te zien. */
export function bouwSanitair(uit: Bouwer, cabine: Cabine, deurhoogte: number) {
  bouwPot(uit, cabine);
  bouwWastafel(uit, cabine);
  bouwKappen(uit, cabine);
  bouwPlinten(uit, cabine);
  bouwKozijn(uit, cabine, deurhoogte);
  // Jashaak en een stalen stootstrip langs de wand.
  const { opWand, van, tot, begin, was } = cabine;
  const haak = opWand(tot - begin - 0.12, 1.62);
  uit.neemOver(staaf([haak[0], haak[1], haak[2]], [haak[0], haak[1] - 0.01, haak[2] - 0.05], 0.009), STAAL);
  uit.neemOver(staaf([haak[0], haak[1] - 0.01, haak[2] - 0.05], [haak[0], haak[1] + 0.025, haak[2] - 0.058], 0.009), STAAL);
  const strip = (a: number, b: number) => {
    const [p, q] = [opWand(a, 0.32, 0.004), opWand(b, 0.32, 0.004)];
    uit.doos([(p[0] + q[0]) / 2, p[1], Math.min(p[2], q[2])], [q[0] - p[0], 0.012, 0.05], STAAL);
  };
  strip(van - begin + 0.01, was + 0.14);
  strip(was + 0.4, tot - begin - 0.01);
}
