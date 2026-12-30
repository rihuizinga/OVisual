import * as THREE from 'three';
import { NAT } from '../../../../materiaal';
import { maakStandplaats, type Werkstuk } from '../neerzetten';
import { kiesBlik, maakOvergang, tekenAlleenInBeeld, type Blik, type Vloeistof } from '../vorm/lagen';
import { maakMetselaar, type Metselaar } from '../vorm/metselaar';
import { naarGastheer } from '../vorm/stap';
import { maakVeel, type Exemplaar, type Veel } from '../vorm/veel';
import { opPlek } from '../vorm/vormen';
import { bouwKerstboom } from './kerstboom';
import { MARKTPLEIN, type Terras, type Terrasplein, type Terrasrij } from './maten';
import { bouwKrijtbord, bouwLuifel, bouwParasol, bouwPlantenbak, bouwSet, bouwSetVeraf, bouwWindscherm, rietstoel } from './meubels';
import { seizoenOp, type Seizoen } from './seizoen';
import { TAFEL_M, tafelsVan, voorkant, type Tafel } from './tafels';

/** Verder weg zie je geen tafels meer. */
const DICHTBIJ_M = 130;
const WEG_M = 170;

/** Bakken aan de zijkanten, en op het plein windschermen en een bord op de hoek. */
function kleedAan(m: Metselaar, terras: Terras, seizoen: Seizoen, scherm = false) {
  const voor = voorkant(terras, seizoen);
  const midden = (voor + terras.achter) / 2;
  for (const x of [terras.van, terras.tot]) m.in(opPlek(x, 0, midden, 90), () => bouwPlantenbak(m, Math.min(1.7, voor - terras.achter)));
  if (!scherm) return;
  // Windscherm aan de pleinkant, met een opening in het midden om binnen te lopen.
  const breed = (terras.tot - terras.van) * 0.3;
  for (const x of [terras.van + breed / 2, terras.tot - breed / 2]) m.in(opPlek(x, 0, voor), () => bouwWindscherm(m, breed));
  m.in(opPlek(terras.van + 0.5, 0, voor + 0.35, 8), () => bouwKrijtbord(m));
}

type VoegToe = ReturnType<typeof maakStandplaats>['voegToe'];

interface Plek {
  stand: THREE.Matrix4;
  grijs?: boolean;
}
/** Tinten over de kleur heen; van ver maakt de laatste van een houten stoel een rieten. */
const [GRIJS, WIT, STROKLEUR] = [new THREE.Color(0.3, 0.31, 0.32), new THREE.Color(1, 1, 1), new THREE.Color(2.4, 3.6, 5)];
/** Binnen deze afstand hebben de stoelen poten en spijlen. */
const STOEL_M = 13;
/** Binnen deze afstand zie je losse takken en lampjes. */
const TAK_M = 45;

const plaats = (matrix: THREE.Matrix4, { x, z, draai }: Tafel, grijs?: boolean): Plek =>
  ({ stand: new THREE.Matrix4().makeRotationY(draai).setPosition(x, 0, z).premultiply(matrix), grijs });

/** Naast elke tweede tafel, zodat de paal niet door het blad steekt. */
const parasolsBij = (tafels: readonly Tafel[]) =>
  tafels.filter((_, i) => i % 2 === 0).map(({ x, z }): Tafel => ({ x: x + TAFEL_M / 2, z, draai: 0 }));

interface Parasols {
  dicht: THREE.Mesh;
  open: THREE.Mesh;
}

/** Bij regen klappen de parasols dicht. */
function klapParasols({ dicht, open }: Parasols) {
  open.visible = NAT.value === 0;
  dicht.visible = !open.visible;
}

function haalWeg(deel: THREE.Mesh) {
  deel.removeFromParent();
  deel.geometry.dispose();
  if (deel instanceof THREE.InstancedMesh) deel.dispose();
}

/** Wat er op de terrassen staat; het ontstaat in stukjes. */
interface Inrichting {
  parasols?: Parasols;
  sets?: Veel;
  vast?: THREE.Mesh;
}

/** De stappen om alles neer te zetten. */
function maakStappen(
  plein: Terrasplein, seizoen: Seizoen, { materiaal }: Vloeistof, voegToe: VoegToe, inrichting: Inrichting,
): (() => void)[] {
  const m = maakMetselaar();
  const [stoelen, paraplekken]: [Exemplaar[], Plek[]] = [[], []];
  const richtIn = (rij: Terrasrij, terras: Terras, nr: number) => {
    const matrix = naarGastheer(rij.bij, plein.bij);
    const tafels = tafelsVan(rij, nr, seizoen);
    const soort = rij.riet ? { soort: 1, verfVer: STROKLEUR } : { soort: 0 };
    stoelen.push(...tafels.map((tafel) => ({ stand: plaats(matrix, tafel).stand, kleur: WIT, ...soort })));
    paraplekken.push(...parasolsBij(tafels).map((tafel) => plaats(matrix, tafel, rij.grijs?.includes(nr))));
    m.in(matrix, () => kleedAan(m, terras, rij.heelJaar ? { ...seizoen, winter: false } : seizoen, rij.scherm));
  };
  return [
    ...plein.luifels.map((luifel) => () => bouwLuifel(m, luifel)),
    ...plein.rijen.flatMap((rij) => rij.terrassen.map((terras, nr) => () => richtIn(rij, terras, nr))),
    ...(seizoen.kerstboom && plein.boom ? [() => bouwKerstboom(m)] : []),
    () => {
      const fijn = [maakVorm(bouwSet), maakVorm((deel) => bouwSet(deel, rietstoel))];
      inrichting.sets = maakVeel({ fijn, grof: maakVorm(bouwSetVeraf), stukken: stoelen, dichtbij: STOEL_M }, materiaal, voegToe);
    },
    () => {
      const [dicht, open] = [voegToe(maakParasols(false, paraplekken, materiaal)), voegToe(maakParasols(true, paraplekken, materiaal))];
      inrichting.parasols = { dicht, open };
    },
    () => {
      inrichting.vast = voegToe(new THREE.Mesh(m.klaar(), materiaal));
      tekenAlleenInBeeld(inrichting.vast);
    },
  ];
}

/** Terrassen, luifels en in december de kerstboom. Ze bestaan alleen als je op of vlak bij het plein bent. */
export function maakTerras(stof: Vloeistof, plein: Terrasplein = MARKTPLEIN): Werkstuk {
  const { groep, zet, ver, voegToe } = maakStandplaats(plein.bij);
  const boom = plein.boom ?? { x: 0, z: 0 };
  let stappen: (() => void)[] = [];
  let staat: Inrichting | null = null;
  let blik: Blik = 'ver';
  const wissel = maakOvergang(stof.vloei);
  const [punt, draaiTerug] = [new THREE.Vector3(), new THREE.Quaternion()];

  function ruimOp() {
    staat?.sets?.opruimen();
    [staat?.parasols?.dicht, staat?.parasols?.open, staat?.vast].forEach((deel) => deel && haalWeg(deel));
    staat = null;
    stappen = [];
  }
  /** Wat dichtbij is wordt fijn, en de rest eenvoudig. Geeft terug of de boom nog aan het wisselen is. */
  function kijk({ x, z }: { x: number; z: number }): boolean {
    if (!staat) return false;
    if (staat.parasols) klapParasols(staat.parasols);
    const hier = punt.set(x, 0, z).sub(groep.position).applyQuaternion(draaiTerug.copy(groep.quaternion).invert());
    staat.sets?.ververs(hier.x, hier.z);
    if (!staat.vast) return false;
    blik = kiesBlik(Math.hypot(hier.x - boom.x, hier.z - boom.z), TAK_M, blik);
    return wissel(staat.vast, blik);
  }
  return {
    groep, zet,
    ververs(camera, tot, nu) {
      const afstand = ver(camera);
      if (afstand > WEG_M) ruimOp();
      if (!staat && afstand <= DICHTBIJ_M) {
        staat = {};
        stappen = maakStappen(plein, seizoenOp(nu), stof, voegToe, staat);
      }
      const bouwt = stappen.length > 0;
      while (stappen.length && performance.now() < tot) stappen.shift()!();
      return kijk(camera) || bouwt;
    },
    opruimen() {
      ruimOp();
      groep.removeFromParent();
    },
  };
}

/** Alle parasols, in één tekenopdracht. */
function maakParasols(open: boolean, plekken: readonly Plek[], materiaal: THREE.Material): THREE.InstancedMesh {
  const veel = new THREE.InstancedMesh(maakVorm((m) => bouwParasol(m, open)), materiaal, plekken.length);
  plekken.forEach(({ stand, grijs }, i) => {
    veel.setMatrixAt(i, stand);
    veel.setColorAt(i, grijs ? GRIJS : WIT);
  });
  veel.computeBoundingSphere();
  return veel;
}

function maakVorm(bouw: (m: Metselaar) => void) {
  const m = maakMetselaar();
  bouw(m);
  return m.klaar();
}
