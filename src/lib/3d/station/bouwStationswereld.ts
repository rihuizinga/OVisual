import * as THREE from 'three';
import type { GeplaatsteStalling } from '../fiets';
import { maakDweilplekken } from './basis/dweilplekken';
import type { Plattegrond, Voorziening } from '@/services/ov/types';
import { voltooi, type Werk } from '../navigatie/werk';
import type { Materialen } from '../spoor/materialen';
import type { Punt } from '../spoor/spoorpad';
import { PERRON_Y } from '../spoor/wereld';
import type { Plaats } from '../wereld/typen';
import { bouwAlgemeen } from './algemeen/bouwAlgemeen';
import { maakStationsmaterialen } from './basis/materialen';
import type { Stelsel } from './basis/stelsel';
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
  /** Bouwt ook stations die we niet met de hand hebben uitgewerkt, uit de kaart en de lijst van NS. Nog in opbouw. */
  algemeen?: boolean;
  /** Hoort waarom een station uit de kaart nog niet te lopen is; het antwoord is dan null. */
  meldReden?: (reden: string) => void;
}

/** Hoger dan dit onder de straat zie je alleen de hal, lager alleen de perrons, tenzij je bij de vide staat. */
const DIEP_Y = -6;

/**
 * Bouwt een heel station als onderdeel van de wereld: straat, hal en perrons in één doorlopende ruimte.
 * Geeft null voor een station dat nog niet is uitgewerkt; met `algemeen` alleen als de kaart te weinig weet. Toon dan het gewone station.
 */
export function bouwStationswereld(plattegrond: Plattegrond, code: string, opties?: Opties): UitgewerktStation | null {
  return voltooi(werkStationswereld(plattegrond, code, opties));
}

/**
 * Hetzelfde station in kleine hapjes, zodat het beeld niet stilvalt: roep elk beeld een paar keer `next()` aan tot het klaar is.
 * Stop je halverwege, gooi het werk dan gewoon weg; er staat nog niets in beeld.
 */
export function* werkStationswereld(
  plattegrond: Plattegrond,
  code: string,
  { voorzieningen = [], eigenInrichting, algemeen = false, meldReden }: Opties = {},
): Werk<UitgewerktStation | null> {
  if (code !== 'DT' && !algemeen) return null;
  const materialen = maakStationsmaterialen(kiesIdentiteit(code, plattegrond));
  const stof = { plattegrond, materialen, voorzieningen, eigenInrichting };
  const deel = code === 'DT' ? yield* bouwDelft(stof) : yield* bouwAlgemeen({ ...stof, meldReden });
  if (!deel) {
    for (const materiaal of Object.values(materialen)) if (materiaal instanceof THREE.Material) materiaal.dispose();
    return null;
  }
  const { plaats, schermen, deurwerk, zicht, gaten, vervangt, sporen } = deel;
  const { stalling, gemist } = { stalling: undefined, gemist: undefined, ...deel };
  const { stelsel } = plaats;
  const { lagen, ververs } = yield* plaats.bouw();
  const vloerplekken = yield* maakDweilplekken(stelsel, plaats.vloeren, plaats.hindernissen);
  const groep = new THREE.Group().add(lagen.boven, lagen.onder);
  groep.rotation.y = stelsel.draai;
  groep.position.set(stelsel.oorsprong[0], 0, stelsel.oorsprong[1]);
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
    ...(stalling && { stalling }),
    ...(gemist && { gemist }),
    vloerplekken,
    bijGebeurtenis(luister) {
      plaats.luisteraars.add(luister);
      return () => void plaats.luisteraars.delete(luister);
    },
    ...inWereld(stelsel, { gaten, vervangt, sporen }),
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
    opruimen: () => ruimAllesOp(groep, stalling),
  };
}

type Lijnen = Record<'gaten' | 'vervangt' | 'sporen', readonly (readonly Punt[])[]>;

/** Omtrekken en lijnen van het station, omgerekend naar meters in de wereld. */
function inWereld({ naarWereld }: Stelsel, { gaten, vervangt, sporen }: Lijnen) {
  const zet = (lijnen: readonly (readonly Punt[])[]) => lijnen.map((lijn) => lijn.map(([v, u]) => naarWereld(v, u)));
  return { gaten: zet(gaten), vervangt: zet(vervangt), sporen: zet(sporen) };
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
function ruimAllesOp(groep: THREE.Object3D, geplaatst?: GeplaatsteStalling) {
  groep.removeFromParent();
  geplaatst?.stalling.opruimen();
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
