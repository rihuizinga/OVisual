import * as THREE from 'three';
import { balk, schuineBalk, snij, vlakte, wandvlak, type Bouwsel, type Stof } from '../../../fiets';
import { bouwRomp, bouwVoorkant, bouwWiel } from '../../../scooter/vorm/delen';
import { vormVan } from '../../../scooter/vorm/geparkeerd';
import { ACHTERAS, VOORAS } from '../../../scooter/vorm/maten';
import type { Punt } from '../../../spoor/spoorpad';
import type { Hindernis } from '../../../wereld/typen';
import {
  DEUR_X, DREMPEL_M, HAL, HAL_HOOG, lampen, langsWest, maakHalplan, naden, padHoogte, RIJPLEKKEN, ROOD, SCHUIN,
  SCHUINE_RAND, STROOK_M, VOEGEN_Z,
} from './plan';
import { bouwKantoor } from './kantoor';

/** Lengte van een vloerplaat en de halve breedte van een voeg. */
const [PLAAT_M, DUN_M] = [2.65, 0.009];

type Plek = readonly [number, number, number];

/** Plat vlak met vier hoeken; je ziet het aan de kant waar de hoeken tegen de klok in lopen. */
export function vierhoek(b: Bouwsel, hoeken: readonly [Plek, Plek, Plek, Plek], stof: Stof) {
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(hoeken.flat(), 3));
  vorm.setAttribute('uv', new THREE.Float32BufferAttribute(new Array<number>(8).fill(0), 2)).setIndex([0, 1, 2, 0, 2, 3]);
  vorm.computeVertexNormals();
  b.vorm(vorm, stof);
}

/** Schuin plafond langs de westwand, met betonnen balken en een lichtlijn op de knik. */
function bouwSchuin(b: Bouwsel) {
  for (const [i, [muur2, binnen2]] of SCHUINE_RAND.slice(1).entries()) {
    const [muur, binnen] = SCHUINE_RAND[i]!;
    const op = ([x, z]: Punt, y: number): Plek => [x, y, z];
    vierhoek(b, [op(muur, SCHUIN.laag), op(binnen, HAL_HOOG), op(binnen2, HAL_HOOG), op(muur2, SCHUIN.laag)], 'houtwol');
    balk(b, { van: binnen, tot: binnen2 }, [0.08, 0.04], HAL_HOOG - 0.02, 'led');
    const aantal = Math.round(Math.abs(muur2[1] - muur[1]) / 5.3);
    for (let k = i ? 0 : 1; k < aantal; k++) {
      const deel = k / aantal;
      const punt = (a: Punt, c: Punt, y: number) => new THREE.Vector3(a[0] + (c[0] - a[0]) * deel, y, a[1] + (c[1] - a[1]) * deel);
      schuineBalk(b, punt(muur, muur2, SCHUIN.laag - 0.06), punt(binnen, binnen2, HAL_HOOG - 0.06), [0.4, 0.22], 'houtwol');
    }
  }
}

/** Ronde koker onder elke lichtkoepel, met daglicht bovenin en twee spots. */
function bouwKoepels(b: Bouwsel) {
  const top = HAL_HOOG + 0.32;
  for (const { plek: [x, z], straal } of maakHalplan().gaten!) {
    const koker = new THREE.CylinderGeometry(straal, straal, top - HAL_HOOG, 24, 1, true).scale(-1, 1, 1);
    const normaal = koker.getAttribute('normal');
    for (let i = 0; i < normaal.count; i++) normaal.setXYZ(i, -normaal.getX(i), 0, -normaal.getZ(i));
    b.vorm(koker.translate(x, (top + HAL_HOOG) / 2, z), 'wit');
    b.vorm(new THREE.CircleGeometry(straal, 24).rotateX(Math.PI / 2).translate(x, top, z), 'led');
    for (const kant of [-1, 1]) {
      b.buis([x + kant * 0.75, top - 0.22, -z], [x + kant * 0.75, top, -z], 0.09, 'wit', 12);
      b.vorm(new THREE.CircleGeometry(0.07, 12).rotateX(Math.PI / 2).translate(x + kant * 0.75, top - 0.224, z), 'licht');
    }
  }
}

/** Verspringende voegen tussen de grote betonplaten, over de hele vloer. */
function legVoegen(b: Bouwsel) {
  const y = 0.004;
  const voeg = (x0: number, x1: number, z0: number, z1: number) =>
    vierhoek(b, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], 'kunststof');
  VOEGEN_Z.forEach((z, i) => {
    const [van, tot] = snij(HAL, z)[0]!;
    voeg(van, tot, z - DUN_M, z + DUN_M);
    const volgende = VOEGEN_Z[i + 1];
    if (volgende === undefined) return;
    const [van2, tot2] = snij(HAL, volgende)[0]!;
    const begin = Math.ceil(Math.max(van, van2) / PLAAT_M) * PLAAT_M + (i % 2 ? PLAAT_M / 2 : 0);
    for (let x = begin; x < Math.min(tot, tot2); x += PLAAT_M) voeg(x - DUN_M, x + DUN_M, volgende, z);
  });
}

/** Groene lampjes boven het brede pad wijzen de nooduitgang. */
function hangNoodlampen(b: Bouwsel) {
  RIJPLEKKEN.forEach(({ borden }, i) => {
    const [x, z] = borden[1]!.plek;
    if (i % 2) b.doos([x - 1, HAL_HOOG - 0.14, -(z + 2.65)], [0.05, 0.2, 0.34], 'noodgroen');
  });
}

const LAKKEN = ['#1a1c1f', '#d9d7d0', '#1f2a3a', '#23262a', '#5b1f22'];
/** Een scooter van iemand zelf: zonder koffer en opschrift van een verhuurder. */
const gewoneScooter = (kleur: string) => vormVan(kleur, (b) => {
  bouwRomp(b, 0);
  bouwVoorkant(b, 0);
  for (const as of [VOORAS, ACHTERAS]) bouwWiel(b, as, 0);
});

/** Rails voor één laag fietsen, een rood vak en een rij scooters. */
function bouwWestkant(b: Bouwsel): Hindernis[] {
  vlakte(b, ROOD, 0.006, 'baksteen');
  langsWest.forEach(({ muur, plek, hoek, rood }, i) => {
    const naar = (deel: number, y: number): [number, number, number] => (
      [muur[0] + (plek[0] - muur[0]) * deel, y, -(muur[1] + (plek[1] - muur[1]) * deel)]);
    if (!rood) {
      b.buis(naar(0.25, 0.03), naar(1.75, 0.03), 0.028, 'verzinkt', 5);
      return b.buis(naar(0.42, 0.03), naar(0.42, 0.62), 0.016, 'verzinkt', 5);
    }
    // Een scooter is breder dan een fiets.
    if (i % 2 || i % 10 === 0) return;
    b.gekleurd(gewoneScooter(LAKKEN[(i / 2) % LAKKEN.length]!).rotateY(-hoek).translate(plek[0], 0, plek[1]));
  });
  return SCHUINE_RAND.slice(1).map(([tot], i) => ({ ...wandvlak({ van: SCHUINE_RAND[i]![0], tot }, STROOK_M, 1.2) }));
}

/** Aan de kant van het fietspad is de muur van baksteen met gaatjes, waar daglicht door valt. */
function bouwBaksteen(b: Bouwsel) {
  const [van, tot] = [SCHUINE_RAND[0]![0], DEUR_X[1]];
  const z = van[1] - 0.2;
  b.doos([(van[0] + tot) / 2, HAL_HOOG / 2, -z], [tot - van[0], HAL_HOOG, 0.1], 'baksteen');
  for (let rij = 0; rij < 11; rij++) {
    const y = 0.7 + rij * 0.14;
    for (let x = van[0] + 1 + (rij % 2) * 0.15; x < tot - 0.4; x += 0.3) {
      vierhoek(b, [[x, y, z - 0.056], [x, y + 0.055, z - 0.056], [x + 0.12, y + 0.055, z - 0.056], [x + 0.12, y, z - 0.056]], 'led');
    }
  }
}

/** Van het fietspad loopt de vloer nog een klein stukje af. */
function legDrempel(b: Bouwsel) {
  const [oost, west] = DEUR_X;
  vierhoek(b, [
    [west, padHoogte(west), 0.02], [oost, padHoogte(oost), 0.02], [oost, 0.004, -DREMPEL_M], [west, 0.004, -DREMPEL_M],
  ], 'betonplaat');
}

export function bouwInrichting(b: Bouwsel): Hindernis[] {
  bouwSchuin(b);
  bouwKoepels(b);
  legVoegen(b);
  hangNoodlampen(b);
  bouwBaksteen(b);
  legDrempel(b);
  for (const lamp of lampen) balk(b, lamp, [0.13, 0.06], HAL_HOOG - 0.05, 'lamp');
  for (const naad of naden) balk(b, naad, [0.09, 0.03], HAL_HOOG - 0.012, 'wit');
  return [...bouwWestkant(b), ...bouwKantoor(b)];
}
