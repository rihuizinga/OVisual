import * as THREE from 'three';
import { naarUv, type Indeling } from './beeld/atlas';
import { MATEN, plaatvorm, tekeningVan } from './beeld/borden';
import { omtrek } from './beeld/tekenBord';
import { ONDERBORD_M } from './hangplek';

type Punt2 = readonly [x: number, y: number];

const DIK_M = 0.012;
const PAAL_M = 0.035;
/** De paal staat een eind in de grond, want een plein kan bol liggen. */
const INGRAVEN_M = 0.5;

function maakVorm(plekken: number[], normalen: number[], uv: number[], index: number[]) {
  return new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(plekken, 3))
    .setAttribute('normal', new THREE.Float32BufferAttribute(normalen, 3))
    .setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    .setIndex(index);
}

/** Platte plaat met het bord aan de voorkant (+z) en grijs aan de achterkant. `hoeken` lopen met de klok mee, van voren gezien. */
function plaat(hoeken: readonly Punt2[], uv: readonly Punt2[], grijs: Punt2) {
  const aantal = hoeken.length;
  const kant = (z: number) => hoeken.flatMap(([x, y]) => [x, y, z]);
  const waaier = Array.from({ length: aantal - 2 }, (_, i) => [0, i + 2, i + 1]);
  return maakVorm(
    [...kant(DIK_M / 2), ...kant(-DIK_M / 2)],
    [...hoeken.flatMap(() => [0, 0, 1]), ...hoeken.flatMap(() => [0, 0, -1])],
    [...uv.flat(), ...hoeken.flatMap(() => grijs)],
    [...waaier.flat(), ...waaier.flatMap(([a, b, c]) => [a! + aantal, c! + aantal, b! + aantal])],
  );
}

const midden = ({ grijs, hoog }: Indeling) => naarUv(grijs, hoog, 50, 50);

/** Het bord met de voorkant naar +z en het midden op nul, in meters. */
export function bordvorm(beeld: string, indeling: Indeling) {
  const tekening = tekeningVan(beeld)!;
  const vorm = plaatvorm(tekening);
  const meters = Math.max(...MATEN[vorm]) / 100;
  const hoeken = omtrek(vorm);
  // Een driehoek vult zijn vak niet in de hoogte; het midden van het vak is ook het midden van de plaat.
  return plaat(
    hoeken.map(([x, y]) => [(x - 50) * meters, (50 - y) * meters]),
    hoeken.map(([x, y]) => naarUv(indeling.borden.get(beeld)!, indeling.hoog, x, y)), midden(indeling),
  );
}

export function tekstvorm(tekst: string, indeling: Indeling) {
  const [b, h] = [ONDERBORD_M[0] / 2, ONDERBORD_M[1] / 2];
  const vak = indeling.teksten.get(tekst)!;
  const uv = ([[0, 0], [100, 0], [100, 100], [0, 100]] as const).map(([x, y]) => naarUv(vak, indeling.hoog, x, y));
  return plaat([[-b, h], [b, h], [b, -h], [-b, -h]], uv, midden(indeling));
}

/** Paal van een meter hoog, met de voet op nul; rek hem in de hoogte uit. */
export function paalvorm(indeling: Indeling) {
  const vorm = new THREE.CylinderGeometry(PAAL_M, PAAL_M, 1, 6).translate(0, 0.5, 0);
  const uv = vorm.getAttribute('uv');
  const [u, v] = midden(indeling);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u, v);
  return vorm;
}

const [stand, draai, maat, plek] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1), new THREE.Vector3()];
const OMHOOG = new THREE.Vector3(0, 1, 0);

/** Plaat op `uit` meter voor het hart van de paal, met de voorkant naar `kijktNaar` graden: 0 is noord, met de klok mee. */
export function zetPlaat([x, z]: Punt2, y: number, kijktNaar: number, uit: number) {
  const hoek = (kijktNaar * Math.PI) / 180;
  return stand.compose(
    plek.set(x + Math.sin(hoek) * uit, y, z - Math.cos(hoek) * uit), draai.setFromAxisAngle(OMHOOG, Math.PI - hoek), maat.setScalar(1),
  );
}

export const zetPaal = ([x, z]: Punt2, top: number) =>
  stand.compose(plek.set(x, -INGRAVEN_M, z), draai.identity(), maat.set(1, top + INGRAVEN_M, 1));
