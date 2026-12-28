import * as THREE from 'three';
import { buis, doos, schijf, stang, verf, zacht, type Vorm } from '../../station/basis/vormen';
import { bouwBanken } from './banken';
import { BINNEN, HOOG, KUIP, VLOER } from './maten';
import { BANKHOUT, CHROOM, CREME, LICHTHOUT, MAT, MESSING, PANEEL, ROODHOUT, STAAL, VLOERVERF, WIJZERPLAAT, WIT } from './verven';

/** Hier staat de gids, naast het stuurwiel; de schipper zit er rechts van op de kruk. */
export const GIDSPLEK = { x: -0.15, y: VLOER, z: -2.75 } as const;
const STUUR = { y: 0.82, z: -3.68, straal: 0.24, spaken: 5 } as const;

function kuip(): Vorm[] {
  const { van, tot } = KUIP;
  const [lang, midden] = [tot - van, (van + tot) / 2];
  return [
    doos([BINNEN * 2, 0.02, lang], [0, VLOER - 0.02, midden], VLOERVERF),
    doos([0.44, 0.008, lang - 1], [0, VLOER, midden + 0.4], MAT),
    ...[-1, 1].flatMap((kant) => [
      doos([0.03, HOOG.rand - VLOER, lang], [kant * (BINNEN - 0.005), VLOER, midden], CREME),
      doos([0.03, HOOG.rand - HOOG.boord + 0.02, lang], [kant * (BINNEN + 0.025), HOOG.boord - 0.02, midden], WIT),
      doos([0.075, 0.045, lang], [kant * (BINNEN - 0.02), HOOG.rand - 0.03, midden], ROODHOUT),
    ]),
  ];
}

/** Groot houten wiel met een messing naaf; het kijkt naar achteren, naar de schipper. */
function stuurwiel(): Vorm[] {
  const { straal, spaken } = STUUR;
  const delen = [
    verf(new THREE.TorusGeometry(straal, 0.018, 8, 32), ROODHOUT),
    ...Array.from({ length: spaken }, (_, i) => {
      const hoek = Math.PI / 2 + (i / spaken) * Math.PI * 2;
      return stang([0, 0, 0], [Math.cos(hoek) * straal, Math.sin(hoek) * straal, 0], 0.016, ROODHOUT);
    }),
    verf(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 16).rotateX(Math.PI / 2), MESSING),
  ];
  return delen.map((deel) => deel.rotateX(-0.25).translate(0, STUUR.y, STUUR.z));
}

function dashboard(): Vorm[] {
  const z = KUIP.van + 0.06;
  const meters = [-0.42, -0.24, 0.24, 0.42, 0.62].map((x, i) => schijf(i % 2 ? 0.045 : 0.032, [x, 0.8, z + 0.003], WIJZERPLAAT));
  const knoppen = [-0.85, -0.75, -0.65, 0.78, 0.88].map((x) => doos([0.03, 0.03, 0.02], [x, 0.78, z], CHROOM));
  return [
    doos([BINNEN * 2 - 0.06, HOOG.rand - VLOER, 0.04], [0, VLOER, KUIP.van + 0.02], CREME),
    zacht([1.96, 0.22, 0.5], [0, HOOG.rand, z - 0.25], PANEEL, 0.03),
    zacht([0.6, 0.62, 0.2], [0, VLOER, z + 0.08], LICHTHOUT, 0.01),
    doos([0.64, 0.03, 0.24], [0, VLOER + 0.62, z + 0.08], ROODHOUT),
    stang([0, 0.72, z], [0, STUUR.y, STUUR.z], 0.02, STAAL),
    ...meters, ...knoppen,
  ];
}

/** Het trapje aan bakboord, waar je van de steiger instapt, en de kruk van de schipper. */
function instap(): Vorm[] {
  const [buiten, binnen] = [-1.12, -0.62];
  const treden = [0.2, 0.5, 0.8].map((deel) =>
    doos([0.16, 0.02, 0.42], [buiten + (binnen - buiten) * deel, HOOG.rand + (VLOER - HOOG.rand) * deel, -3.3], STAAL));
  const wangen = [-3.52, -3.08].map((z) => stang([buiten, HOOG.rand, z], [binnen, VLOER, z], 0.022, STAAL));
  return [
    ...treden, ...wangen,
    buis(0.03, 0.5, [0.5, VLOER, -3.35], STAAL), buis(0.17, 0.02, [0.5, VLOER, -3.35], STAAL, 16),
    zacht([0.36, 0.08, 0.34], [0.5, VLOER + 0.48, -3.35], PANEEL, 0.035),
    zacht([0.34, 0.2, 0.04], [0.5, VLOER + 0.66, -3.17], PANEEL, 0.02),
    doos([0.5, 0.02, 0.05], [0, HOOG.rand + 0.21, KUIP.van + 0.02], BANKHOUT),
  ];
}

export const bouwBinnen = (): Vorm[] => [...kuip(), ...stuurwiel(), ...dashboard(), ...instap(), ...bouwBanken()];
