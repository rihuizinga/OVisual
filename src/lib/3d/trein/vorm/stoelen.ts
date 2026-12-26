import * as THREE from 'three';
import type { Stoelplek } from '../plan/typen';
import { binnenmateriaal, maakReeks, type Buiging } from './materialen';
import { Bouwer, kleur, stof } from './bouwer';

/** Tot hier zie je stoelen in detail; verderop alleen hun vorm. */
const DETAIL_M = 9;
/** NS-blauw in de tweede klas, rood in de eerste. */
const BEKLEDING = { 1: new THREE.Color('#6d3239'), 2: new THREE.Color('#3a4765') };
const VOL = kleur('#ffffff');
const DONKER = kleur('#ffffff', 0.62);
/** Kunststof: `glad` bepaalt in het materiaal ook hoe licht het grijs is. */
const SCHAAL = stof('#ffffff', 0, 0.55);
const LEUNING = stof('#ffffff', 0, 0.2);

/** Doorsnede van een kussen: midden, halve breedte, halve dikte, en hoe ver de zijkanten naar voren krullen. */
type Snede = readonly [x: number, y: number, half: number, dik: number, wang: number];
const RONDOM = 12;

/** Kussen dat vloeiend langs zijn doorsneden loopt; `voren` is de kant waar je tegenaan zit. */
function kussen(sneden: readonly Snede[], [vx, vy]: readonly [number, number]): THREE.BufferGeometry {
  const [plekken, index]: [number[], number[]] = [[], []];
  const bol = (waarde: number) => Math.sign(waarde) * Math.sqrt(Math.abs(waarde));
  const eind = sneden.length - 1;
  sneden.forEach(([x, y, half, dik, wang], s) => {
    for (let i = 0; i < RONDOM; i++) {
      const hoek = ((i + 0.5) / RONDOM) * Math.PI * 2;
      const [opzij, diep] = [bol(Math.cos(hoek)), bol(Math.sin(hoek))];
      const uit = diep * dik + (diep > 0 ? wang * opzij ** 4 : 0);
      plekken.push(x + vx * uit, y + vy * uit, opzij * half);
      if (s === eind) continue;
      const [a, b] = [s * RONDOM + i, s * RONDOM + ((i + 1) % RONDOM)];
      index.push(a, b, a + RONDOM, b, b + RONDOM, a + RONDOM);
    }
  });
  for (const s of [0, eind]) for (let i = 1; i < RONDOM - 1; i++) index.push(s * RONDOM, s * RONDOM + i, s * RONDOM + i + 1);
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plekken, 3));
  vorm.setIndex(index);
  vorm.computeVertexNormals();
  return vorm;
}

/** Zitting, rug en hoofdsteun van een stoel die naar +x kijkt, met de vloer op 0. */
const ZITTING: Snede[] = [
  [-0.17, 0.42, 0.2, 0.03, 0], [-0.14, 0.425, 0.215, 0.055, 0.01], [0.05, 0.43, 0.222, 0.06, 0.022],
  [0.21, 0.445, 0.222, 0.06, 0.018], [0.27, 0.435, 0.212, 0.045, 0.004], [0.29, 0.425, 0.195, 0.02, 0],
];
const RUG: Snede[] = [
  [-0.145, 0.44, 0.19, 0.03, 0], [-0.15, 0.48, 0.212, 0.045, 0.03], [-0.165, 0.68, 0.218, 0.05, 0.05],
  [-0.195, 0.9, 0.212, 0.045, 0.045], [-0.215, 1.02, 0.195, 0.036, 0.02], [-0.222, 1.05, 0.17, 0.016, 0],
];
const HOOFD: Snede[] = [
  [-0.224, 1.055, 0.13, 0.016, 0], [-0.226, 1.08, 0.155, 0.038, 0.02], [-0.236, 1.17, 0.16, 0.042, 0.045],
  [-0.246, 1.245, 0.148, 0.032, 0.03], [-0.25, 1.265, 0.12, 0.012, 0],
];

function mooieStoel(): THREE.BufferGeometry {
  const uit = new Bouwer();
  const voor = [0.99, 0.13] as const;
  uit.neemOver(kussen(ZITTING, [0, 1]), VOL);
  uit.neemOver(kussen(RUG, voor), VOL);
  uit.neemOver(kussen(HOOFD, voor), DONKER);
  // Kunststof schaal achter de rug, armleuningen met een ronde kop, en een smalle voet.
  uit.neemOver(kussen([[-0.2, 0.36, 0.2, 0.012, 0], [-0.215, 0.7, 0.225, 0.02, 0], [-0.262, 1.04, 0.19, 0.012, 0]], voor), SCHAAL);
  for (const kant of [-1, 1]) {
    const arm = kant * 0.235;
    uit.neemOver(kussen([[-0.17, 0.6, 0.014, 0.012, 0], [-0.14, 0.62, 0.021, 0.02, 0], [0.16, 0.63, 0.021, 0.018, 0],
      [0.19, 0.622, 0.012, 0.01, 0]], [0, 1]).translate(0, 0, arm), LEUNING);
    uit.doos([-0.13, 0.52, arm], [0.04, 0.02, 0.18], LEUNING);
  }
  uit.doos([0.03, 0.355, 0], [0.38, 0.36, 0.03], LEUNING);
  uit.doos([-0.02, 0.17, 0], [0.09, 0.26, 0.34], SCHAAL);
  uit.doos([-0.02, 0.012, 0], [0.3, 0.3, 0.02], LEUNING);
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
      const mooi = langs !== null && Math.abs(stoel.langs - langs) < DETAIL_M;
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
