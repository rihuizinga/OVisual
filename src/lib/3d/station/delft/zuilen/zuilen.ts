import * as THREE from 'three';
import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import { maakScherfstof, SCHERF_M } from '../../basis/scherven';
import { buis, draaivorm, type Vorm } from '../../basis/vormen';
import { licht, STAAL } from '../../onderdelen/verven';

/** Geschat van foto's van de eigenaar. */
const [PLINT_M, HALMOZAIEK_M] = [0.12, 3];
/** Een heel aantal scherven rondom, zodat het mozaïek achter de zuil aansluit. */
const RONDOM = 37;
const VOET_R = (RONDOM * SCHERF_M) / (2 * Math.PI);
const KELK_R = 2.4;
const WIT = { kleur: '#f3f1eb', ruw: 0.55 };

/** Mozaïek rond de voet van alle zuilen, in één tekenopdracht. */
function mozaiek(plaats: Bouwplaats, plekken: readonly Punt[], hoog: number, straal: number) {
  const rondom = Math.round((2 * Math.PI * straal) / SCHERF_M);
  const stof = maakScherfstof(plaats.materialen.licht, rondom);
  stof.vertexColors = false;
  const vorm = new THREE.CylinderGeometry(straal, straal, hoog, 28, 1, true).translate(0, hoog / 2, 0);
  const uv = vorm.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rondom * SCHERF_M, uv.getY(i) * hoog);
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
  straal?: number;
  /** Zo ver steekt de kelk van elke zuil uit. */
  kraag?: (nummer: number) => number;
  /** Een gladde kelk met een zachte gloed, en een zwakke ring rond de voet: zo is het in de noordhal en bij de gemeente. */
  warm?: boolean;
}

/** Onderaan is de kelk bijna recht; de ringen zitten waar hij buigt. */
const KELKRINGEN = [0, 0.45, 0.65, 0.79, 0.9, 1] as const;
const ZACHTE_RING = licht('#ffe9c6', 0.5);

/** Een kelk uit één stuk die naar boven toe warm oplicht. */
function gloeikelk([v, u]: Punt, [van, tot]: readonly [number, number], straal: number, kraag: number): Vorm {
  const profiel = KELKRINGEN.map((t): [number, number] => [straal - 0.02 + (kraag - straal) * t ** 4, van + (tot - van) * t]);
  return gloei(draaivorm(profiel, [v, 0, u], WIT, 22), [van, tot]);
}

/** Laat de kelk naar boven toe warm oplichten. */
function gloei(kelk: Vorm, [van, tot]: readonly [number, number]): Vorm {
  const [plek, kleur, stof] = (['position', 'color', 'stof'] as const).map((naam) => kelk.getAttribute(naam));
  const [wit, warm] = [new THREE.Color(WIT.kleur), new THREE.Color('#ffe8cb')];
  for (let i = 0; i < plek!.count; i++) {
    const t = Math.min(1, Math.max(0, (plek!.getY(i) - van) / (tot - van)));
    const { r, g, b } = wit.clone().lerp(warm, 0.75 * t);
    kleur!.setXYZ(i, r, g, b);
    stof!.setZ(i, 0.14 * t * t);
  }
  return kelk;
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
  { kelk: metKelk = true, mozaiekhoog = HALMOZAIEK_M, straal = VOET_R, kraag = () => KELK_R, warm = false }: Zuilwensen = {},
) {
  mozaiek(plaats, plekken, mozaiekhoog, straal);
  for (const [i, [v, u]] of plekken.entries()) {
    const top = hoogte(v, u);
    plaats.lak(buis(straal + 0.02, PLINT_M, [v, 0.02, u], STAAL, 18));
    if (warm) {
      const ring = straal + 0.16;
      plaats.lak(
        gloeikelk([v, u], [mozaiekhoog, top + 0.04], straal, kraag(i)),
        draaivorm([[ring, 0.036], [ring - 0.09, 0.036]], [v, 0, u], ZACHTE_RING, 22),
      );
    } else {
      const wit = metKelk ? kelk(mozaiekhoog, top + 0.06) : recht(mozaiekhoog, top);
      plaats.lak(...wit.map(({ profiel, kleur, gloed }) => draaivorm(profiel, [v, 0, u], { ...WIT, kleur, gloed }, 20)));
    }
    const r = straal + 0.1;
    plaats.contact([[v - r, u - r], [v + r, u - r], [v + r, u + r], [v - r, u + r]], 0);
    plaats.hindernis(rechthoek(v - straal, u - straal, v + straal, u + straal), 0, 5);
  }
}
