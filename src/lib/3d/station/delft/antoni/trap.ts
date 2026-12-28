import * as THREE from 'three';
import { balk, bouwPanelen, vlakte, type Bouwsel } from '../../../fiets';
import type { Punt } from '../../../spoor/spoorpad';
import type { Hindernis, Vloer } from '../../../wereld/typen';
import { ANTONI_Y, DEUR, DEURZUIL, ENTREE_HOOG, HAL_HOOG, KNIK, LOGE, PLAFOND_X, TRAP_M, TRAP_X, VOET } from './plan';

const TREDEN = 13;
/** Aan beide kanten een vlakke strook voor de wielen van je fiets, en een goot in het midden. */
const STROOK_M = 0.5;
/** Zo ver loopt de vloer door in die van de tunnel en in de hal. */
const [OVER_TUNNEL_M, OVER_HAL_M] = [0.55, 0.4];

const [ONDER_X, BOVEN_X] = TRAP_X;
export const trapHoogte = (x: number) => THREE.MathUtils.clamp((x - ONDER_X) / (BOVEN_X - ONDER_X), 0, 1) * TRAP_M;
const plafond = (x: number) => (
  HAL_HOOG + THREE.MathUtils.clamp((x - PLAFOND_X[0]) / (PLAFOND_X[1] - PLAFOND_X[0]), 0, 1) * (ENTREE_HOOG - HAL_HOOG));
/** Plek van de wand op deze x; kant 0 is west, 1 is oost. */
const wandOp = (kant: 0 | 1, x: number) => {
  const [a, b] = [VOET[kant], KNIK[kant]];
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
};

/** Van de hal over de trap tot in de tunnel. */
export const TRAPVLAK: Punt[] = (() => {
  const [west, oost] = DEUR;
  const lang = Math.hypot(oost[0] - west[0], oost[1] - west[1]);
  // Haaks op de tunnelwand, de tunnel in.
  const uit: Punt = [((oost[1] - west[1]) / lang) * OVER_TUNNEL_M, (-(oost[0] - west[0]) / lang) * OVER_TUNNEL_M];
  const verder = ([x, z]: Punt): Punt => [x + uit[0], z + uit[1]];
  return [
    [ONDER_X - OVER_HAL_M, VOET[1][1]], VOET[1], KNIK[1], oost, verder(oost), verder(west), west,
    KNIK[0], VOET[0], [ONDER_X - OVER_HAL_M, VOET[0][1]],
  ];
})();
export const TRAPVLOER: Vloer = { id: 'stallingantoni-trap', soort: 'gang', vlak: TRAPVLAK, hoogte: (x) => trapHoogte(x) };

/** Een balk door de lucht, langs de helling. */
function schuineBalk(b: Bouwsel, van: THREE.Vector3, tot: THREE.Vector3, [breed, hoog]: readonly [number, number]) {
  const lang = van.distanceTo(tot);
  const kijk = new THREE.Matrix4().lookAt(van, tot, new THREE.Vector3(0, 1, 0));
  const vorm = new THREE.BoxGeometry(breed, hoog, lang).applyMatrix4(kijk);
  b.vorm(vorm.translate((van.x + tot.x) / 2, (van.y + tot.y) / 2, (van.z + tot.z) / 2), 'steenbeton');
}

function bouwTreden(b: Bouwsel) {
  const diep = (BOVEN_X - ONDER_X) / TREDEN;
  for (let i = 0; i < TREDEN; i++) {
    const x = ONDER_X + (i + 0.5) * diep;
    const [west, oost, top] = [wandOp(0, x), wandOp(1, x), ((i + 1) * TRAP_M) / TREDEN];
    b.doos([x, top - 0.1, -(west + oost) / 2], [diep + 0.02, 0.2, oost - west - 0.2], 'steenbeton');
    // Rijtje lichte noppen voorop elke trede.
    for (let z = west + STROOK_M + 0.25; z < oost - STROOK_M - 0.2; z += 0.3) {
      if (Math.abs(z - (west + oost) / 2) > 0.2) b.doos([x - diep / 2 + 0.07, top + 0.002, -z], [0.05, 0.006, 0.07], 'streep');
    }
  }
  const punt = (deel: number, naast: (west: number, oost: number) => number, hoog: number) => {
    const x = ONDER_X + (BOVEN_X - ONDER_X) * deel;
    return new THREE.Vector3(x, trapHoogte(x) + hoog, naast(wandOp(0, x), wandOp(1, x)));
  };
  const strook = (naast: (west: number, oost: number) => number, maat: readonly [number, number], hoog: number) =>
    schuineBalk(b, punt(-0.04, naast, hoog), punt(1, naast, hoog), maat);
  strook((west) => west + STROOK_M / 2 + 0.05, [STROOK_M, 0.22], 0);
  strook((_, oost) => oost - STROOK_M / 2 - 0.05, [STROOK_M, 0.22], 0);
  for (const zij of [-0.09, 0.09]) strook((west, oost) => (west + oost) / 2 + zij, [0.07, 0.24], 0.04);
}

/** Dubbele leuning aan beide kanten, op staanders. */
function zetLeuningen(b: Bouwsel) {
  const [begin, eind] = [ONDER_X - 0.3, BOVEN_X + 0.5];
  for (const kant of [0, 1] as const) {
    const naast = (x: number) => wandOp(kant, x) + (kant ? -0.42 : 0.42);
    const buis = (hoog: number, x0: number, x1: number) => b.buis(
      [x0, trapHoogte(x0) + hoog, -naast(x0)], [x1, trapHoogte(x1) + hoog, -naast(x1)], 0.024, 'chroom', 8);
    for (const hoog of [0.95, 0.72]) {
      buis(hoog, begin, ONDER_X);
      buis(hoog, ONDER_X, BOVEN_X);
      buis(hoog, BOVEN_X, eind);
    }
    for (const x of [begin, eind]) b.buis([x, trapHoogte(x) + 0.72, -naast(x)], [x, trapHoogte(x) + 0.95, -naast(x)], 0.024, 'chroom', 8);
    for (let i = 0; i < 4; i++) {
      const x = ONDER_X + 0.4 + (i * (BOVEN_X - ONDER_X - 0.6)) / 3;
      b.doos([x, trapHoogte(x) + 0.42, -naast(x)], [0.06, 0.85, 0.05], 'chroom');
    }
  }
}

/** Donker geperforeerd plafond dat met de trap meeloopt, met een lichtlijn op elke knik. */
function bouwPlafond(b: Bouwsel) {
  const [laag, hoog] = PLAFOND_X;
  const stukken = [ONDER_X, laag, hoog];
  const hoek = (kant: 0 | 1, x: number) => [x, plafond(x), wandOp(kant, x)];
  for (const [i, x0] of stukken.slice(0, -1).entries()) {
    const x1 = stukken[i + 1]!;
    const vorm = new THREE.BufferGeometry();
    vorm.setAttribute('position', new THREE.Float32BufferAttribute([...hoek(0, x0), ...hoek(0, x1), ...hoek(1, x1), ...hoek(1, x0)], 3));
    vorm.setAttribute('uv', new THREE.Float32BufferAttribute(new Array<number>(8).fill(0), 2)).setIndex([0, 1, 2, 0, 2, 3]);
    vorm.computeVertexNormals();
    b.vorm(vorm, 'gaas');
  }
  vlakte(b, [[hoog, wandOp(0, hoog)], KNIK[0], DEUR[0], DEUR[1], KNIK[1], [hoog, wandOp(1, hoog)]], ENTREE_HOOG, 'gaas', true);
  for (const x of stukken) balk(b, { van: [x, wandOp(0, x)], tot: [x, wandOp(1, x)] }, [0.06, 0.03], plafond(x) - 0.02, 'led');
  balk(b, { van: KNIK[0], tot: KNIK[1] }, [0.06, 0.03], ENTREE_HOOG - 0.02, 'led');
}

/** De loge van de beheerder: een lichte kamer met een balie en een klok. */
function bouwLoge(b: Bouwsel): Hindernis[] {
  const [voet, west, hoekZuid, hoekNoord, trap] = LOGE as [Punt, Punt, Punt, Punt, Punt];
  vlakte(b, LOGE, 0.01, 'gietvloer');
  vlakte(b, LOGE, HAL_HOOG + 0.3, 'plafond', true);
  for (const zijde of [{ van: west, tot: hoekZuid }, { van: hoekZuid, tot: hoekNoord }, { van: hoekNoord, tot: trap }])
    bouwPanelen(b, zijde, [0, ENTREE_HOOG], 'wand');
  // Onderaan dicht en daarboven glas, zodat je de beheerder ziet.
  const laag = bouwPanelen(b, { van: voet, tot: west }, [0, 1.05], 'melkglas');
  const midden: Punt = [(voet[0] + west[0]) / 2 + 1, (voet[1] + west[1]) / 2];
  b.doos([midden[0], 0.98, -midden[1]], [0.7, 0.05, 2.6], 'wit');
  b.doos([midden[0] - 0.3, 0.5, -midden[1]], [0.06, 1, 2.6], 'wit');
  b.doos([midden[0], 1.2, -midden[1]], [0.04, 0.32, 0.5], 'zwart');
  return [{ ...laag, tot: HAL_HOOG }];
}

function bouwWanden(b: Bouwsel): Hindernis[] {
  const wand = (van: Punt, tot: Punt, stof: 'melkglas' | 'staal', hoog = ENTREE_HOOG) =>
    bouwPanelen(b, { van, tot }, [0, hoog], stof);
  const trap = LOGE.at(-1)!;
  return [
    wand(KNIK[1], VOET[1], 'melkglas'), wand(DEUR[1], KNIK[1], 'staal'),
    wand(KNIK[0], DEUR[0], 'staal'), wand(trap, KNIK[0], 'melkglas'),
    { ...wand(VOET[0], trap, 'melkglas', 1.35), tot: ENTREE_HOOG },
  ];
}

/** Trap, bordes en loge van stalling 3. */
export function bouwTrap(b: Bouwsel): Hindernis[] {
  bouwTreden(b);
  zetLeuningen(b);
  bouwPlafond(b);
  const bordes: Punt[] = [[BOVEN_X, wandOp(0, BOVEN_X)], KNIK[0], DEUR[0], DEUR[1], KNIK[1], [BOVEN_X, wandOp(1, BOVEN_X)]];
  vlakte(b, bordes, TRAP_M, 'kunststof');
  const { plek: [x, z], straal } = DEURZUIL;
  b.buis([x, TRAP_M, -z], [x, ENTREE_HOOG + 0.8, -z], straal, 'wit', 18);
  const zuil: Hindernis = {
    vlak: [[x - straal, z - straal], [x + straal, z - straal], [x + straal, z + straal], [x - straal, z + straal]],
    van: 0, tot: ENTREE_HOOG,
  };
  // De bovenrand van de opening, tot aan het plafond van de tunnel.
  balk(b, { van: DEUR[0], tot: DEUR[1] }, [0.14, -0.82 - ANTONI_Y - ENTREE_HOOG + 0.1], (ENTREE_HOOG - 0.82 - ANTONI_Y) / 2, 'staal');
  return [...bouwWanden(b), ...bouwLoge(b), zuil];
}
