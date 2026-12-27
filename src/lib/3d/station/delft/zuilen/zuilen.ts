import * as THREE from 'three';
import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import { maakScherfstof, SCHERF_M } from '../../basis/scherven';
import { buis, draaivorm } from '../../basis/vormen';
import { STAAL } from '../../onderdelen/verven';

/** Geschat van foto's van de eigenaar. */
const [PLINT_M, HALMOZAIEK_M] = [0.12, 3];
/** Een heel aantal scherven rondom, zodat het mozaïek achter de zuil aansluit. */
const RONDOM = 55;
const VOET_R = (RONDOM * SCHERF_M) / (2 * Math.PI);
const KELK_R = 2.4;
const WIT = { kleur: '#f3f1eb', ruw: 0.55 };

/** Mozaïek rond de voet van alle zuilen, in één tekenopdracht. */
function mozaiek(plaats: Bouwplaats, plekken: readonly Punt[], hoog: number) {
  const stof = maakScherfstof(plaats.materialen.licht, RONDOM);
  stof.vertexColors = false;
  const vorm = new THREE.CylinderGeometry(VOET_R, VOET_R, hoog, 28, 1, true).translate(0, hoog / 2, 0);
  const uv = vorm.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * RONDOM * SCHERF_M, uv.getY(i) * hoog);
  const reeks = new THREE.InstancedMesh(vorm, stof, plekken.length);
  const matrix = new THREE.Matrix4();
  // Elke zuil een andere kant naar voren, zodat ze niet hetzelfde lijken.
  plekken.forEach(([v, u], i) => reeks.setMatrixAt(i, matrix.makeRotationY(i * 1.7).setPosition(v, 0, u)));
  reeks.castShadow = reeks.receiveShadow = true;
  plaats.los(reeks);
}

interface Deel {
  profiel: [straal: number, y: number][];
  kleur: string;
  gloed: number;
}

/** Een kelk wordt naar boven breder; het licht strijkt er van onderen zacht langs. */
function kelk(van: number, tot: number): Deel[] {
  const op = (t: number): [number, number] => [VOET_R - 0.02 + (KELK_R - VOET_R) * t ** 4, van + (tot - van) * t];
  // Onderaan is de kelk bijna recht; de ringen zitten waar hij buigt.
  const grenzen = [0, 0.45, 0.65, 0.8, 0.91, 1];
  return grenzen.slice(1).map((eind, i) => ({
    profiel: [op(grenzen[i]!), op(eind)],
    kleur: i < 3 ? '#ffe8cc' : WIT.kleur, gloed: 0.3 - i * 0.055,
  }));
}

interface Zuilwensen {
  /** Loopt de zuil uit in een brede kelk, of recht het plafond in? */
  kelk?: boolean;
  mozaiekhoog?: number;
}

/** Hoe breed de witte kraag is waarmee een rechte zuil in het plafond overgaat. */
const KRAAG_M = 0.24;
/** Rechte zuil, met bovenaan een smalle kraag die de opening tussen de latten afsluit. */
const recht = (van: number, tot: number): Deel[] => {
  const r = VOET_R - 0.02;
  return [
    { profiel: [[r, van], [r, tot - 0.2]], kleur: WIT.kleur, gloed: 0 },
    {
      profiel: [[r, tot - 0.2], [r + 0.04, tot - 0.09], [r + KRAAG_M, tot - 0.05], [r + KRAAG_M, tot + 0.2]],
      kleur: WIT.kleur, gloed: 0.04,
    },
  ];
};

/** Ronde zuilen: een metalen rand, mozaïek en daarboven glad wit tot in het plafond. */
export function bouwZuilen(
  plaats: Bouwplaats, plekken: readonly Punt[], hoogte: (v: number, u: number) => number,
  { kelk: metKelk = true, mozaiekhoog = HALMOZAIEK_M }: Zuilwensen = {},
) {
  mozaiek(plaats, plekken, mozaiekhoog);
  for (const [v, u] of plekken) {
    const top = hoogte(v, u);
    const wit = metKelk ? kelk(mozaiekhoog, top + 0.06) : recht(mozaiekhoog, top);
    plaats.lak(
      buis(VOET_R + 0.02, PLINT_M, [v, 0.02, u], STAAL, 20),
      ...wit.map(({ profiel, kleur, gloed }) => draaivorm(profiel, [v, 0, u], { ...WIT, kleur, gloed }, 20)),
    );
    const r = VOET_R + 0.1;
    plaats.contact([[v - r, u - r], [v + r, u - r], [v + r, u + r], [v - r, u + r]], 0);
    plaats.hindernis(rechthoek(v - VOET_R, u - VOET_R, v + VOET_R, u + VOET_R), 0, 5);
  }
}
