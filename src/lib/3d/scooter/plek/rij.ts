import * as THREE from 'three';
import { maakFietsmateriaal } from '../../fiets/vorm/materiaal';
import { stuurBij } from '../../materiaal/stuurBij';
import type { Plaats, Stand } from '../../wereld/typen';
import type { Merk } from '../merken';
import { opschriftvorm, vormGeparkeerd } from '../vorm/geparkeerd';
import type { Fijnheid } from '../vorm/maten';
import { maakOpschriftstof } from '../vorm/opschrift';

/** Een huurscooter die klaarstaat op zijn bok. */
export interface Huurscooter extends Stand {
  id: string;
  merk: Merk;
}

/** Tot hier zie je alles, tot daar de ronde vormen, en daarna een eenvoudige vorm die verderop verdwijnt. */
const [FIJN_M, ROND_M, ZICHT_M] = [5, 18, 90];
/** Verder weg lees je de naam niet meer. */
const LEES_M = 30;
const HOOGUIT_FIJN = 2;
const OPNIEUW_M = 1;

const [MATRIX, PLEK, STAND, MAAT] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)];
const OMHOOG = new THREE.Vector3(0, 1, 0);

function maakReeks(vorm: THREE.BufferGeometry, stof: THREE.Material, ruimte: number, schaduw: boolean) {
  const reeks = new THREE.InstancedMesh(vorm, stof, ruimte);
  reeks.castShadow = schaduw;
  reeks.receiveShadow = true;
  reeks.visible = false;
  return reeks;
}
type Reeks = ReturnType<typeof maakReeks>;

function vul(reeks: Reeks, scooters: readonly Stand[]) {
  scooters.forEach(({ x, y, z, hoek }, i) =>
    reeks.setMatrixAt(i, MATRIX.compose(PLEK.set(x, y, z), STAND.setFromAxisAngle(OMHOOG, -hoek), MAAT)));
  reeks.count = scooters.length;
  reeks.visible = scooters.length > 0;
  stuurBij(reeks);
  if (reeks.visible) reeks.computeBoundingSphere();
}

/** Alle scooters van één merk: hooguit vier tekenopdrachten, en geen enkele als ze uit beeld of ver weg zijn. */
function maakMerkrij(merk: Merk, aantal: number, stof: THREE.Material) {
  const reeks = (fijn: Fijnheid, ruimte = aantal) => maakReeks(vormGeparkeerd(merk, fijn), stof, ruimte, fijn > 0);
  const opschrift = maakOpschriftstof(merk);
  const [fijn, rond, ver] = [reeks(2, Math.min(HOOGUIT_FIJN, aantal)), reeks(1), reeks(0)];
  const naam = maakReeks(opschriftvorm(), opschrift, aantal, false);
  return {
    reeksen: [fijn, rond, ver, naam],
    /** Van dichtbij naar ver. */
    zet(rij: readonly { scooter: Huurscooter; m: number }[]) {
      const isFijn = (m: number, i: number) => m < FIJN_M && i < HOOGUIT_FIJN;
      const kies = (hoort: (m: number, i: number) => boolean) => rij.filter(({ m }, i) => hoort(m, i)).map(({ scooter }) => scooter);
      vul(fijn, kies(isFijn));
      vul(rond, kies((m, i) => m < ROND_M && !isFijn(m, i)));
      vul(ver, kies((m) => m >= ROND_M));
      vul(naam, kies((m) => m < LEES_M));
    },
    opruimen() {
      opschrift.map?.dispose();
      opschrift.dispose();
    },
  };
}

/** Alle scooters die ergens klaarstaan. Je kunt er een uit halen, en hem ergens anders terugzetten. */
export function maakScooterrij(begin: readonly Huurscooter[]) {
  let alle = [...begin];
  // Wie geparkeerd staat, heeft zijn lampen uit.
  const { materiaal } = maakFietsmateriaal();
  const merken = [...new Set(alle.map(({ merk }) => merk))];
  const per = new Map(merken.map((merk) => [merk, maakMerkrij(merk, alle.filter((een) => een.merk === merk).length, materiaal)]));
  const groep = new THREE.Group();
  groep.name = 'huurscooters';
  for (const { reeksen } of per.values()) groep.add(...reeksen);
  let laatst: Plaats | null = null;

  function verdeel(ik: Plaats) {
    laatst = { ...ik };
    const dichtbij = alle.map((scooter) => ({ scooter, m: Math.hypot(scooter.x - ik.x, scooter.y - ik.y, scooter.z - ik.z) }))
      .filter(({ m }) => m < ZICHT_M).sort((a, b) => a.m - b.m);
    for (const [merk, rij] of per) rij.zet(dichtbij.filter(({ scooter }) => scooter.merk === merk));
  }
  return {
    groep,
    alle: (): readonly Huurscooter[] => alle,
    haalWeg(id: string) {
      alle = alle.filter((een) => een.id !== id);
      if (laatst) verdeel(laatst);
    },
    zetNeer(scooter: Huurscooter) {
      alle = [...alle.filter(({ id }) => id !== scooter.id), scooter];
      if (laatst) verdeel(laatst);
    },
    /** Elk beeld, met de plek van de camera; kost niets zolang die stilstaat. */
    ververs(ik: Plaats) {
      if (!laatst || Math.hypot(ik.x - laatst.x, ik.y - laatst.y, ik.z - laatst.z) > OPNIEUW_M) verdeel(ik);
    },
    opruimen() {
      groep.removeFromParent();
      for (const rij of per.values()) {
        for (const reeks of rij.reeksen) {
          reeks.geometry.dispose();
          reeks.dispose();
        }
        rij.opruimen();
      }
      materiaal.dispose();
    },
  };
}

export type Scooterrij = ReturnType<typeof maakScooterrij>;
