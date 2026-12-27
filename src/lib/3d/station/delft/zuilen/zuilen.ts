import * as THREE from 'three';
import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import { maakScherfstof, SCHERF_M, type Scherfkeuze } from '../../basis/scherven';
import { buis, draaivorm, type Vorm } from '../../basis/vormen';
import { licht, STAAL } from '../../onderdelen/verven';

/**
 * Geschat van foto's: een stalen plint, mozaïek tot ongeveer 60 procent, een smalle lichtrand, en daarboven glad wit tot in
 * een brede, vlakke schotel onder het gewelf.
 */
const [PLINT_M, HALMOZAIEK_M] = [0.15, 3.75];
/** Een heel aantal scherven rondom, zodat het mozaïek achter de zuil aansluit. */
const RONDOM = 37;
const VOET_R = (RONDOM * SCHERF_M) / (2 * Math.PI);
const [KRAAG_R, SCHIJF_R] = [1.7, 2.15];
const WIT = { kleur: '#f3f1eb', ruw: 0.55 };
const WARMWIT = licht('#ffe9c6', 0.85);

/** Mozaïek rond de voet van alle zuilen, in één tekenopdracht. */
function mozaiek(plaats: Bouwplaats, plekken: readonly Punt[], hoog: number, straal: number, scherf: Scherfkeuze) {
  const { maat = SCHERF_M } = scherf;
  const rondom = Math.round((2 * Math.PI * straal) / maat);
  const stof = maakScherfstof(plaats.materialen.licht, rondom, scherf);
  stof.vertexColors = false;
  const vorm = new THREE.CylinderGeometry(straal, straal, hoog, 28, 1, true).translate(0, hoog / 2, 0);
  const uv = vorm.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rondom * maat, uv.getY(i) * hoog);
  const reeks = new THREE.InstancedMesh(vorm, stof, plekken.length);
  const matrix = new THREE.Matrix4();
  // Elke zuil een andere kant naar voren, zodat ze niet hetzelfde lijken.
  plekken.forEach(([v, u], i) => reeks.setMatrixAt(i, matrix.makeRotationY(i * 1.7).setPosition(v, 0, u)));
  reeks.castShadow = reeks.receiveShadow = true;
  plaats.los(reeks);
}

interface Zuilkeuze {
  /** Zonder schijf loopt de zuil als een kelk door in het witte plafond. */
  schijf?: boolean;
  straal?: number;
  /** Zo ver steekt de kelk uit. */
  kraag?: (nummer: number) => number;
  scherf?: Scherfkeuze;
  /** Zachte warme gloed onder de kelk, met een zwakkere ring rond de voet. */
  warm?: boolean;
}

const ZACHTE_RING = licht('#ffe9c6', 0.5);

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

/**
 * Ronde zuilen die als een paddenstoel uitlopen in een gloeiende schijf, met een lichtring rond de voet.
 */
export function bouwZuilen(
  plaats: Bouwplaats, plekken: readonly Punt[], hoogte: (v: number, u: number) => number, mozaiekhoog = HALMOZAIEK_M,
  { schijf: metSchijf = true, straal = VOET_R, kraag = () => KRAAG_R, scherf = {}, warm = false }: Zuilkeuze = {},
) {
  mozaiek(plaats, plekken, mozaiekhoog, straal, scherf);
  for (const [i, [v, u]] of plekken.entries()) {
    const schijf = hoogte(v, u) - (metSchijf ? 0.12 : -0.04);
    const profiel = Array.from({ length: 9 }, (_, stap): [number, number] => {
      const t = stap / 8;
      return [straal - 0.02 + (kraag(i) - straal) * t ** 4, mozaiekhoog + (schijf - mozaiekhoog) * t];
    });
    const [ring, y] = [straal + 0.16, 0.036];
    plaats.lak(
      buis(straal + 0.02, PLINT_M, [v, 0.02, u], STAAL, 24),
      warm ? gloei(draaivorm(profiel, [v, 0, u], WIT, 28), [mozaiekhoog, schijf]) : draaivorm(profiel, [v, 0, u], WIT, 20),
      draaivorm([[ring, y], [ring - 0.09, y]], [v, 0, u], warm ? ZACHTE_RING : WARMWIT, 28),
    );
    if (metSchijf) {
      plaats.lak(
        draaivorm([[straal + 0.012, mozaiekhoog], [straal + 0.012, mozaiekhoog + 0.035]], [v, 0, u], WARMWIT, 20),
        buis(SCHIJF_R, 0.09, [v, schijf, u], WARMWIT, 28),
      );
    }
    const r = straal + 0.1;
    plaats.contact([[v - r, u - r], [v + r, u - r], [v + r, u + r], [v - r, u + r]], 0);
    plaats.hindernis(rechthoek(v - straal, u - straal, v + straal, u + straal), 0, 5);
  }
}
