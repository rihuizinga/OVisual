import * as THREE from 'three';
import { maakToeval } from '@/lib/rekenen/toeval';
import { maakStandplaats, type Werkstuk } from '../neerzetten';
import { maakMetselaar, type Metselaar } from '../vorm/metselaar';
import { opPlek } from '../vorm/vormen';
import { bouwKerstboom } from './kerstboom';
import { LUIFELS, NOORDKANT, TERRASSEN, type Terras } from './maten';
import { bouwKrijtbord, bouwLuifel, bouwParasol, bouwPlantenbak, bouwSet } from './meubels';
import { seizoenOp, type Seizoen } from './seizoen';

/** Verder weg zie je geen tafels meer. */
const DICHTBIJ_M = 130;
const WEG_M = 170;
/** Ruimte per tafel met stoelen. */
const TAFEL_M = 1.9;
const ZAAD = 2611;

export interface Tafel {
  x: number;
  z: number;
  draai: number;
}

/** Waar de tafels van één terras staan. In de winter blijft alleen de rij het dichtst bij de gevel over. */
export function zetTafels({ van, tot, voor, achter }: Terras, { winter }: Seizoen, zaad: number): Tafel[] {
  const toeval = maakToeval(zaad);
  const [breed, diep] = [tot - van, winter ? TAFEL_M : voor - achter];
  const [rijen, kolommen] = [Math.max(1, Math.floor(diep / TAFEL_M)), Math.floor(breed / TAFEL_M)];
  return Array.from({ length: rijen * kolommen }, (_, i) => ({
    x: van + ((i % kolommen) + 0.5) * (breed / kolommen) + (toeval() - 0.5) * 0.24,
    z: achter + (Math.floor(i / kolommen) + 0.5) * (diep / rijen) + (toeval() - 0.5) * 0.24,
    draai: toeval() * Math.PI * 2,
  }));
}

/** Bakken aan de zijkanten, een bord op de hoek en om de tafel een parasol. */
function kleedAan(m: Metselaar, terras: Terras, tafels: readonly Tafel[], { winter }: Seizoen) {
  const voor = winter ? terras.achter + TAFEL_M : terras.voor;
  const midden = (voor + terras.achter) / 2;
  for (const x of [terras.van, terras.tot]) m.in(opPlek(x, 0, midden, 90), () => bouwPlantenbak(m, Math.min(2.2, voor - terras.achter)));
  m.in(opPlek(terras.van + 0.5, 0, voor + 0.35, 8), () => bouwKrijtbord(m));
  tafels.forEach(({ x, z }, i) => {
    // Naast de tafel, zodat de paal niet door het blad steekt.
    if (i % 2 === 0) m.in(opPlek(x + TAFEL_M / 2, 0, z), () => bouwParasol(m, !winter));
  });
}

/** Terrassen, luifels en in december de kerstboom. Ze bestaan alleen als je op of vlak bij de Markt bent. */
export function maakTerras(materiaal: THREE.Material): Werkstuk {
  const { groep, zet, ver, voegToe } = maakStandplaats(NOORDKANT);
  let bezig: { m: Metselaar; stappen: (() => void)[] } | null = null;
  let staat: THREE.Mesh[] = [];

  function begin(seizoen: Seizoen) {
    const m = maakMetselaar();
    const alle: Tafel[] = [];
    const stappen = LUIFELS.map((luifel) => () => bouwLuifel(m, luifel));
    TERRASSEN.forEach((terras, i) => stappen.push(() => {
      const tafels = zetTafels(terras, seizoen, ZAAD + i);
      alle.push(...tafels);
      kleedAan(m, terras, tafels, seizoen);
    }));
    if (seizoen.kerstboom) stappen.push(() => bouwKerstboom(m));
    stappen.push(() => staat.push(voegToe(maakSets(alle, materiaal))), () => staat.push(voegToe(new THREE.Mesh(m.klaar(), materiaal))));
    return { m, stappen };
  }
  function ruimOp() {
    for (const deel of staat) {
      deel.removeFromParent();
      deel.geometry.dispose();
      if (deel instanceof THREE.InstancedMesh) deel.dispose();
    }
    staat = [];
    bezig = null;
  }
  return {
    groep, zet,
    ververs(camera, tot, nu) {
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

function maakSets(tafels: readonly Tafel[], materiaal: THREE.Material): THREE.InstancedMesh {
  const m = maakMetselaar();
  bouwSet(m);
  const sets = new THREE.InstancedMesh(m.klaar(), materiaal, tafels.length);
  tafels.forEach(({ x, z, draai }, i) => sets.setMatrixAt(i, new THREE.Matrix4().makeRotationY(draai).setPosition(x, 0, z)));
  sets.computeBoundingSphere();
  return sets;
}
