import * as THREE from 'three';
import { NAT } from '../../../../materiaal';
import { maakStandplaats, type Werkstuk } from '../neerzetten';
import { maakMetselaar, type Metselaar } from '../vorm/metselaar';
import { naarGastheer } from '../vorm/stap';
import { opPlek } from '../vorm/vormen';
import { bouwKerstboom } from './kerstboom';
import { LUIFELS, NOORDKANT, RIJEN, type Terras, type Terrasrij } from './maten';
import { bouwKrijtbord, bouwLuifel, bouwParasol, bouwPlantenbak, bouwSet, bouwWindscherm, rietstoel } from './meubels';
import { seizoenOp, type Seizoen } from './seizoen';
import { TAFEL_M, voorkant, zetTafels, type Tafel } from './tafels';

/** Verder weg zie je geen tafels meer. */
const DICHTBIJ_M = 130;
const WEG_M = 170;
const ZAAD = 2611;

/** Bakken aan de zijkanten, en op het plein windschermen en een bord op de hoek. */
function kleedAan(m: Metselaar, terras: Terras, seizoen: Seizoen, scherm = false) {
  const voor = voorkant(terras, seizoen);
  const midden = (voor + terras.achter) / 2;
  for (const x of [terras.van, terras.tot]) m.in(opPlek(x, 0, midden, 90), () => bouwPlantenbak(m, Math.min(2.2, voor - terras.achter)));
  if (!scherm) return;
  // Windscherm aan de pleinkant, met een opening in het midden om binnen te lopen.
  const breed = (terras.tot - terras.van) * 0.3;
  for (const x of [terras.van + breed / 2, terras.tot - breed / 2]) m.in(opPlek(x, 0, voor), () => bouwWindscherm(m, breed));
  m.in(opPlek(terras.van + 0.5, 0, voor + 0.35, 8), () => bouwKrijtbord(m));
}

interface Plek {
  stand: THREE.Matrix4;
  grijs?: boolean;
}
const [GRIJS, WIT] = [new THREE.Color(0.3, 0.31, 0.32), new THREE.Color(1, 1, 1)];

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

/** Terrassen, luifels en in december de kerstboom. Ze bestaan alleen als je op of vlak bij de Markt bent. */
export function maakTerras(materiaal: THREE.Material): Werkstuk {
  const { groep, zet, ver, voegToe } = maakStandplaats(NOORDKANT);
  let bezig: { m: Metselaar; stappen: (() => void)[] } | null = null;
  let staat: THREE.Mesh[] = [];
  let parasols: Parasols | null = null;

  function begin(seizoen: Seizoen) {
    const m = maakMetselaar();
    const [hout, riet, paraplekken]: [Plek[], Plek[], Plek[]] = [[], [], []];
    const stappen = LUIFELS.map((luifel) => () => bouwLuifel(m, luifel));
    const richtIn = (rij: Terrasrij, terras: Terras, nr: number) => {
      const matrix = naarGastheer(rij.bij, NOORDKANT);
      const tafels = zetTafels(terras, seizoen, ZAAD + nr);
      (rij.riet ? riet : hout).push(...tafels.map((tafel) => plaats(matrix, tafel)));
      paraplekken.push(...parasolsBij(tafels).map((tafel) => plaats(matrix, tafel, rij.grijs?.includes(nr))));
      m.in(matrix, () => kleedAan(m, terras, seizoen, rij.scherm));
    };
    for (const rij of RIJEN) rij.terrassen.forEach((terras, nr) => stappen.push(() => richtIn(rij, terras, nr)));
    if (seizoen.kerstboom) stappen.push(() => bouwKerstboom(m));
    const zetVeel = (bouw: (m: Metselaar) => void, plekken: readonly Plek[]) => {
      const veel = voegToe(maakVeel(bouw, plekken, materiaal));
      staat.push(veel);
      return veel;
    };
    stappen.push(
      // Onder een parasol zie je de schaduw van een stoel niet.
      () => void (zetVeel(bouwSet, hout).castShadow = false),
      () => riet.forEach(({ stand }) => m.in(stand, () => bouwSet(m, rietstoel))),
      () => {
        const dicht = zetVeel((deel) => bouwParasol(deel, false), paraplekken);
        parasols = { dicht, open: zetVeel((deel) => bouwParasol(deel, true), paraplekken) };
      },
      () => staat.push(voegToe(new THREE.Mesh(m.klaar(), materiaal))),
    );
    return { m, stappen };
  }
  function ruimOp() {
    staat.forEach(haalWeg);
    staat = [];
    bezig = parasols = null;
  }
  return {
    groep, zet,
    ververs(camera, tot, nu) {
      if (parasols) klapParasols(parasols);
      const afstand = ver(camera);
      if (afstand > WEG_M && (staat.length || bezig)) ruimOp();
      if (!bezig && (staat.length || afstand > DICHTBIJ_M)) return false;
      bezig ??= begin(seizoenOp(nu));
      while (bezig.stappen.length && performance.now() < tot) bezig.stappen.shift()!();
      if (bezig.stappen.length === 0) bezig = null;
      return true;
    },
    opruimen() {
      ruimOp();
      groep.removeFromParent();
    },
  };
}

/** Hetzelfde ding op veel plekken, in één tekenopdracht. */
function maakVeel(bouw: (m: Metselaar) => void, plekken: readonly Plek[], materiaal: THREE.Material): THREE.InstancedMesh {
  const m = maakMetselaar();
  bouw(m);
  const veel = new THREE.InstancedMesh(m.klaar(), materiaal, plekken.length);
  plekken.forEach(({ stand }, i) => veel.setMatrixAt(i, stand));
  if (plekken.some(({ grijs }) => grijs)) plekken.forEach(({ grijs }, i) => veel.setColorAt(i, grijs ? GRIJS : WIT));
  veel.computeBoundingSphere();
  return veel;
}
