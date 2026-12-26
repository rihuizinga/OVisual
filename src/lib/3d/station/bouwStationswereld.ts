import * as THREE from 'three';
import type { GeplaatsteStalling } from '../fiets';
import { maakDweilplekken } from './basis/dweilplekken';
import type { Plattegrond, Voorziening } from '@/services/ov/types';
import type { Materialen } from '../spoor/materialen';
import type { Punt } from '../spoor/spoorpad';
import { PERRON_Y } from '../spoor/wereld';
import type { Plaats } from '../wereld/typen';
import { maakStationsmaterialen } from './basis/materialen';
import { bouwDelft } from './delft/bouwDelft';
import { kiesIdentiteit } from './identiteit';
import type { Stationswinkel, UitgewerktStation } from './typen';

interface Opties {
  /** Niet meer nodig: in de tunnel ligt eigen spoor. Meegeven mag, we doen er niets mee. */
  spoorstof?: Materialen;
  /** Echte winkels en diensten; zonder deze lijst blijven de panden dicht en zonder naam. */
  voorzieningen?: readonly Voorziening[];
  /**
   * Waar dit `true` zegt, bouwen we een leeg pand: wanden, plafond, luifel, naam en rolluik, zonder spullen, glas of vloer.
   * Zet er zelf een winkel in met `plaatsWinkel` op `winkel.pand.plek`.
   */
  eigenInrichting?: (winkel: Stationswinkel) => boolean;
}

/** Hoger dan dit onder de straat zie je alleen de hal, lager alleen de perrons, tenzij je bij de vide staat. */
const DIEP_Y = -6;

/**
 * Bouwt een heel station als onderdeel van de wereld: straat, hal en perrons in één doorlopende ruimte.
 * Geeft null voor een station dat nog niet is uitgewerkt; toon dan het gewone station.
 */
export function bouwStationswereld(
  plattegrond: Plattegrond,
  code: string,
  { voorzieningen = [], eigenInrichting }: Opties = {},
): UitgewerktStation | null {
  if (code !== 'DT') return null;
  const materialen = maakStationsmaterialen(kiesIdentiteit(code, plattegrond));
  const deel = bouwDelft({ plattegrond, materialen, voorzieningen, eigenInrichting });
  if (!deel) {
    for (const stof of Object.values(materialen)) if (stof instanceof THREE.Material) stof.dispose();
    return null;
  }
  const { plaats, schermen, deurwerk, zicht, gaten, vervangt, sporen } = deel;
  const { stelsel } = plaats;
  const { lagen, ververs } = plaats.bouw();
  const groep = new THREE.Group().add(lagen.boven, lagen.onder);
  groep.rotation.y = stelsel.draai;
  groep.position.set(stelsel.oorsprong[0], 0, stelsel.oorsprong[1]);
  const naarWereld = (lijn: readonly Punt[]) => lijn.map(([v, u]) => stelsel.naarWereld(v, u));

  const kies = maakZicht(lagen, zicht);

  return {
    groep,
    vloeren: plaats.vloeren,
    hindernissen: plaats.hindernissen,
    zitplekken: plaats.zitplekken,
    plekken: plaats.plekken,
    geluidsbronnen: plaats.geluidsbronnen,
    liften: plaats.liften,
    perrons: plaats.perrons,
    winkels: plaats.winkels,
    bedienbaar: plaats.bedienbaar,
    bakken: plaats.bakken,
    stalling: deel.stalling,
    vloerplekken: maakDweilplekken(stelsel, plaats.vloeren, plaats.hindernissen),
    bijGebeurtenis(luister) {
      plaats.luisteraars.add(luister);
      return () => void plaats.luisteraars.delete(luister);
    },
    gaten: gaten.map(naarWereld),
    vervangt: vervangt.map(naarWereld),
    sporen: sporen.map(naarWereld),
    basis: deel.y - PERRON_Y,
    openDeur: deurwerk.open,
    zetVertrekken: schermen.zetVertrekken,
    zetLampen(sterkte) {
      materialen.licht.hal.value = 0.42 + 0.3 * sterkte;
    },
    ververs(sec, ik) {
      const [x, z] = stelsel.naarLokaal([ik.x, ik.z]);
      const hier = { x, y: ik.y, z };
      kies(hier);
      for (const doe of ververs) doe(hier);
      for (const beweger of plaats.bewegers) if (beweger.altijd || lagen[beweger.laag].visible) beweger.ververs(sec, hier);
    },
    beweegt: () => plaats.bewegers.length > 0,
    opruimen: () => ruimAllesOp(groep, deel.stalling),
  };
}

type Lagen = Record<'boven' | 'onder', THREE.Group>;

/** Toont alleen de verdieping die je kunt zien; bij de vide zijn dat ze allebei. */
function maakZicht(lagen: Lagen, zicht: { v: number; u: number; straal: number }) {
  const werpers: THREE.Object3D[] = [];
  lagen.boven.traverse((deel) => deel.castShadow && werpers.push(deel));
  let schaduw = true;
  return (ik: Plaats) => {
    const bijVide = Math.hypot(ik.x - zicht.v, ik.z - zicht.u) < zicht.straal;
    lagen.onder.visible = ik.y < -1 || bijVide;
    lagen.boven.visible = ik.y > DIEP_Y || bijVide;
    // Op het perron komt geen zon: dan hoeft het gebouw boven je ook geen schaduw te maken.
    if (schaduw === ik.y > DIEP_Y) return;
    schaduw = !schaduw;
    for (const deel of werpers) deel.castShadow = schaduw;
  };
}

/** Geeft vormen, texturen en materialen vrij, behalve wat gedeeld wordt. */
function ruimAllesOp(groep: THREE.Object3D, { stalling }: GeplaatsteStalling) {
  groep.removeFromParent();
  stalling.opruimen();
  groep.traverse((deel) => {
    if (!(deel instanceof THREE.Mesh)) return;
    if (deel instanceof THREE.InstancedMesh || deel instanceof THREE.BatchedMesh) deel.dispose();
    deel.geometry.dispose();
    for (const materiaal of [deel.material].flat() as THREE.MeshStandardMaterial[]) {
      // Gedeelde vloeren blijven staan voor de rest van de wereld.
      if (materiaal.userData.gedeeld) continue;
      materiaal.map?.dispose();
      materiaal.dispose();
    }
  });
}
