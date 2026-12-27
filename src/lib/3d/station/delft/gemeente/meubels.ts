import * as THREE from 'three';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { buis, doos, draaivorm, profiel, stang, type Verf, verf, type Vorm, zacht } from '../../basis/vormen';
import { licht, STAAL, ZWART } from '../../onderdelen/verven';
import { zetNeer } from '../../verticaal/helling';
import {
  BANK_BREED, BANK_HOOG, BANK_LANG, BANKEN, BALIESTOELEN, EIK_DIEP, EIK_HOOG, EIK_LANG, EIKEN, KAMERS, NUMMERZUILEN, ONTVANGST,
  ONTVANGST_DELEN, type Stand, TAFELS, TAFELSTOELEN, vanaf,
} from './indeling';

export const LAKWIT: Verf = { kleur: '#f2f1ec', ruw: 0.35 };
const LEER: Verf = { kleur: '#1d2748', ruw: 0.8 };
const STOF: Verf = { kleur: '#7d8085', ruw: 0.95 };
const EIK: Verf = { kleur: '#b5a288', ruw: 0.9 };
/** Licht en donker wisselen elkaar af als een fijne nerf. */
const NERF = ['#b5a288', '#ab987d', '#bcaa91', '#b09d82', '#b8a68c'];
const DELEN = 20;
const LICHTLIJN = licht('#ffd9a0', 0.9);

/** Vormen met de voorkant naar +z komen zo op hun plek te staan. */
export const opPlek = ({ plek: [v, u], voor }: Stand) =>
  new THREE.Matrix4().makeRotationY(Math.atan2(voor[0], voor[1])).setPosition(v, 0, u);

/** Afgeronde plaat, plat op de vloer, vanaf `y`. */
function plaat([breed, diep]: readonly [number, number], rond: number, y: number, hoog: number, stijl: Verf): Vorm {
  const [b, d] = [breed / 2, diep / 2];
  const vlak = new THREE.Shape();
  vlak.moveTo(-b + rond, -d);
  for (const [x, z, van] of [[b, -d, -90], [b, d, 0], [-b, d, 90], [-b, -d, 180]] as const) {
    const [mx, mz] = [x - Math.sign(x) * rond, z - Math.sign(z) * rond];
    vlak.absarc(mx, mz, rond, THREE.MathUtils.degToRad(van), THREE.MathUtils.degToRad(van + 90), false);
  }
  const vorm = new THREE.ExtrudeGeometry(vlak, { depth: hoog, bevelEnabled: false, curveSegments: 5 });
  return verf(vorm.rotateX(-Math.PI / 2).translate(0, y, 0), stijl);
}

/** Grijze stoffen kuip op een dun wit frame. */
export function stoel(): Vorm[] {
  const poten = [-0.2, 0.2].flatMap((x) => [
    stang([x, 0, 0.2], [x * 0.9, 0.42, 0.16], 0.012, LAKWIT, 5), stang([x, 0, -0.22], [x * 0.9, 0.42, -0.14], 0.012, LAKWIT, 5),
    stang([x, 0.01, 0.2], [x, 0.01, -0.22], 0.012, LAKWIT, 5),
  ]);
  const kuip = profiel([
    [0.23, 0.4], [0.23, 0.45], [-0.12, 0.44], [-0.19, 0.5], [-0.25, 0.84], [-0.29, 0.84], [-0.24, 0.47], [-0.14, 0.4],
  ], 0.44, [0, 0, 0], STOF);
  return [kuip, ...poten, ...[-0.225, 0.225].map((x) => zacht([0.035, 0.2, 0.34], [x, 0.44, -0.06], STOF, 0.015))];
}

/** Scherm op een arm, `y` is het werkblad. */
export function schermOpArm(x: number, y: number, z: number, graden: number): Vorm[] {
  return [
    buis(0.05, 0.015, [x, y, z], ZWART, 10), stang([x, y, z], [x, y + 0.36, z], 0.016, STAAL, 6),
    doos([0.54, 0.33, 0.03], [x, y + 0.42, z], ZWART, { draai: [0, graden, 0] }),
  ];
}

function bank(leuning: boolean): Vorm[] {
  const vormen = [
    plaat([BANK_LANG - 0.3, BANK_BREED - 0.3], 0.3, 0.02, 0.1, STAAL),
    plaat([BANK_LANG, BANK_BREED], 0.36, 0.12, 0.2, LAKWIT),
    plaat([BANK_LANG - 0.04, BANK_BREED - 0.04], 0.34, 0.32, BANK_HOOG - 0.32, LEER),
  ];
  if (!leuning) return vormen;
  // Naar boven toe smaller: je leunt er aan twee kanten schuin tegenaan.
  const rug = profiel([[0.16, 0], [0.05, 0.42], [-0.05, 0.42], [-0.16, 0]], BANK_LANG - 0.7, [0, BANK_HOOG, 0], LEER);
  return [...vormen, rug];
}

function ontvangst(plaats: Bouwplaats) {
  for (const { opzij, terug, graden } of ONTVANGST_DELEN) {
    const hoek = (graden * Math.PI) / 180;
    const stand: Stand = { plek: vanaf(ONTVANGST, opzij, terug), voor: [Math.sin(hoek), -Math.cos(hoek)] };
    zetNeer(plaats, opPlek(stand), [
      doos([1.98, 0.9, 0.5], [0, 0.12, 0.1], LAKWIT),
      doos([2.04, 0.05, 0.8], [0, 1.02, 0], LAKWIT),
      doos([1.96, 0.035, 0.03], [0, 0.085, 0.34], LICHTLIJN),
      doos([1.9, 0.09, 0.4], [0, 0, 0.06], ZWART),
      ...(graden === 0 ? [] : schermOpArm(0, 1.07, -0.12, 180)),
    ]);
  }
}

/** Zuil waar je een nummer trekt; het scherm zelf komt van het bordenvel. */
const nummerzuil = (): Vorm[] => [
  doos([0.5, 0.045, 0.4], [0, 0, 0], STAAL),
  zacht([0.36, 1.05, 0.2], [0, 0.02, -0.02], LAKWIT, 0.03),
  zacht([0.46, 0.62, 0.09], [0, 1.0, 0], ZWART, 0.02, {}),
  doos([0.14, 0.02, 0.06], [0, 0.88, 0.09], ZWART),
];

/** Lichte eiken wand met een werkblad aan de kant van de hal. */
const eiken = (): Vorm[] => [
  ...Array.from({ length: DELEN }, (_, i) => doos(
    [EIK_LANG / DELEN, EIK_HOOG, 0.05], [((i + 0.5) / DELEN - 0.5) * EIK_LANG, 0, -EIK_DIEP / 2 + 0.03],
    { kleur: NERF[(i * 3 + (i >> 2)) % NERF.length]!, ruw: 0.9 },
  )),
  doos([EIK_LANG, 0.04, EIK_DIEP - 0.05], [0, 0.74, 0.02], EIK),
  ...[-1, 0, 1].map((k) => doos([0.04, 0.74, EIK_DIEP - 0.1], [k * (EIK_LANG / 2 - 0.02), 0, 0], EIK)),
];

const tafel = (): Vorm[] => [
  buis(0.26, 0.015, [0, 0, 0], LAKWIT, 20), buis(0.03, 0.72, [0, 0.01, 0], LAKWIT, 10), buis(0.42, 0.03, [0, 0.72, 0], EIK, 28),
];

/** Sticker op de vloer bij de zuilen: wit met een blauwe rand. */
function stickers(plaats: Bouwplaats) {
  const { plek: [v, u] } = NUMMERZUILEN[1]!;
  const ring = (binnen: number, buiten: number, y: number, kleur: string) =>
    draaivorm([[binnen, y], [buiten, y]], [v + 1.3, 0, u], { kleur, ruw: 0.6 }, 36);
  plaats.lak(ring(0, 0.44, 0.032, '#f4f4f0'), ring(0.44, 0.5, 0.032, '#1d4f9c'), ring(0, 0.16, 0.035, '#1d4f9c'));
}

/** Kozijnen en meubels van de twee glazen spreekkamers. Het glas zelf staat er altijd. */
function kamers(plaats: Bouwplaats) {
  const { voor, west, midden, oost } = KAMERS;
  for (const v of [west, midden - 0.9, midden, midden + 0.9, oost]) plaats.lak(doos([0.05, 2.6, 0.08], [v, 0, voor], ZWART));
  plaats.lak(doos([oost - west, 0.06, 0.08], [(oost + west) / 2, 2.57, voor], ZWART), doos([0.08, 0.06, 3.7], [west, 2.57, -64.05], ZWART));
  for (const v of [(west + midden) / 2, (midden + oost) / 2]) {
    plaats.lak(...tafel().map((vorm) => vorm.translate(v, 0, -64.2)));
    for (const kant of [-1, 1]) zetNeer(plaats, opPlek({ plek: [v + kant * 0.8, -64.2], voor: [-kant, 0] }), stoel());
  }
}

export function zetMeubels(plaats: Bouwplaats) {
  for (const zit of [...BALIESTOELEN, ...TAFELSTOELEN]) zetNeer(plaats, opPlek(zit), stoel());
  for (const stand of BANKEN) zetNeer(plaats, opPlek(stand), bank(stand.leuning));
  for (const stand of NUMMERZUILEN) zetNeer(plaats, opPlek(stand), nummerzuil());
  for (const stand of EIKEN) zetNeer(plaats, opPlek(stand), eiken());
  for (const plek of TAFELS) zetNeer(plaats, opPlek({ plek, voor: [0, 1] }), tafel());
  ontvangst(plaats);
  stickers(plaats);
  kamers(plaats);
}
