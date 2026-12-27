import * as THREE from 'three';
import { NAT } from '../../../../materiaal';
import { maakStandplaats, type Werkstuk } from '../neerzetten';
import { maakMetselaar, type Metselaar } from '../vorm/metselaar';
import { opPlek } from '../vorm/vormen';
import { bouwKerstboom } from './kerstboom';
import { LUIFELS, NOORDKANT, TERRASSEN, type Terras } from './maten';
import { bouwKrijtbord, bouwLuifel, bouwParasol, bouwPlantenbak, bouwSet, bouwWindscherm } from './meubels';
import { seizoenOp, type Seizoen } from './seizoen';
import { TAFEL_M, voorkant, zetTafels, type Tafel } from './tafels';

/** Verder weg zie je geen tafels meer. */
const DICHTBIJ_M = 130;
const WEG_M = 170;
const ZAAD = 2611;

/** Bakken aan de zijkanten, windschermen voor en een bord op de hoek. */
function kleedAan(m: Metselaar, terras: Terras, seizoen: Seizoen) {
  const voor = voorkant(terras, seizoen);
  const midden = (voor + terras.achter) / 2;
  for (const x of [terras.van, terras.tot]) m.in(opPlek(x, 0, midden, 90), () => bouwPlantenbak(m, Math.min(2.2, voor - terras.achter)));
  // Windscherm aan de pleinkant, met een opening in het midden om binnen te lopen.
  const breed = (terras.tot - terras.van) * 0.3;
  for (const x of [terras.van + breed / 2, terras.tot - breed / 2]) m.in(opPlek(x, 0, voor), () => bouwWindscherm(m, breed));
  m.in(opPlek(terras.van + 0.5, 0, voor + 0.35, 8), () => bouwKrijtbord(m));
}

interface Parasols {
  dicht: THREE.Mesh;
  open: THREE.Mesh;
}

/** Bij regen klappen de parasols dicht. */
function klapParasols({ dicht, open }: Parasols) {
  open.visible = NAT.value === 0;
  dicht.visible = !open.visible;
}

/** Terrassen, luifels en in december de kerstboom. Ze bestaan alleen als je op of vlak bij de Markt bent. */
export function maakTerras(materiaal: THREE.Material): Werkstuk {
  const { groep, zet, ver, voegToe } = maakStandplaats(NOORDKANT);
  let bezig: { m: Metselaar; stappen: (() => void)[] } | null = null;
  let staat: THREE.Mesh[] = [];
  let parasols: Parasols | null = null;

  function begin(seizoen: Seizoen) {
    const m = maakMetselaar();
    const [alle, paraplekken]: [Tafel[], Tafel[]] = [[], []];
    const stappen = LUIFELS.map((luifel) => () => bouwLuifel(m, luifel));
    TERRASSEN.forEach((terras, i) => stappen.push(() => {
      const tafels = zetTafels(terras, seizoen, ZAAD + i);
      alle.push(...tafels);
      // Naast elke tweede tafel, zodat de paal niet door het blad steekt.
      paraplekken.push(...tafels.filter((_, i) => i % 2 === 0).map(({ x, z }) => ({ x: x + TAFEL_M / 2, z, draai: 0 })));
      kleedAan(m, terras, seizoen);
    }));
    if (seizoen.kerstboom) stappen.push(() => bouwKerstboom(m));
    const zetVeel = (bouw: (m: Metselaar) => void, plekken: readonly Tafel[]) => {
      const veel = voegToe(maakVeel(bouw, plekken, materiaal));
      staat.push(veel);
      return veel;
    };
    stappen.push(
      // Onder een parasol zie je de schaduw van een stoel niet.
      () => void (zetVeel(bouwSet, alle).castShadow = false),
      () => {
        const dicht = zetVeel((deel) => bouwParasol(deel, false), paraplekken);
        parasols = { dicht, open: zetVeel((deel) => bouwParasol(deel, true), paraplekken) };
      },
      () => staat.push(voegToe(new THREE.Mesh(m.klaar(), materiaal))),
    );
    return { m, stappen };
  }
  function ruimOp() {
    for (const deel of staat) {
      deel.removeFromParent();
      deel.geometry.dispose();
      if (deel instanceof THREE.InstancedMesh) deel.dispose();
    }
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
function maakVeel(bouw: (m: Metselaar) => void, plekken: readonly Tafel[], materiaal: THREE.Material): THREE.InstancedMesh {
  const m = maakMetselaar();
  bouw(m);
  const veel = new THREE.InstancedMesh(m.klaar(), materiaal, plekken.length);
  plekken.forEach(({ x, z, draai }, i) => veel.setMatrixAt(i, new THREE.Matrix4().makeRotationY(draai).setPosition(x, 0, z)));
  veel.computeBoundingSphere();
  return veel;
}
