import * as THREE from 'three';
import { ruimHelemaalOp } from '../omgeving/ruimOp';
import { maakPadzoeker, middenVanTrein, type PadPlek, type Punt, type Spoorpad } from '../spoor/spoorpad';
import { SPOOR_Y } from '../spoor/wereld';
import type { Plaats, Werelddeel } from '../wereld/typen';
import type { GeladenTrein } from './bouwTrein';
import { maakDeurdienst, type Deurdienst } from './deurdienst';
import { maakLoopdeel, TREINSTELSEL, wereldstelsel, type Loopdeel } from './loopvlakken';
import { bouwDelen } from './vorm/bouwDelen';
import { Spoorbocht, type TreinPlek } from './vorm/spoorbocht';
import { DICHTBIJ_M, maakStoelen } from './vorm/stoelen';

export type Kant = 1 | -1 | null;

interface Opzet {
  /** Kant van het perron: 1 is rechts als je van de voorkant naar achteren kijkt. Null als er geen perron is. */
  kant?: Kant;
  /** Hoogte van de verdieping waar het spoor op ligt; in Delft onder de straat. */
  basis?: number;
  /** Komt voor de namen van vloeren en stoelen, uniek per trein. */
  naam?: string;
}

export interface Treinwereld extends Werelddeel, Loopdeel {
  ververs: (sec: number, ik: Plaats) => void;
  beweegt: () => boolean;
  lengte: number;
  kant: Kant;
  zetKant: (kant: Kant) => void;
  /** Rijdt de trein nu? Dan zijn de deuren dicht. Volgt vanzelf uit `zetOp`. */
  rijdt: () => boolean;
  /** Zet de trein ergens op de baan; elk beeld aan te roepen. `neus` is de voorkant, de trein staat daarachter. */
  zetOp: (plekOp: (langs: number) => PadPlek, neus: number) => void;
  /** Zet de trein stil op de stopplek van een spoor, met de neus naar het doel. */
  parkeer: (pad: Spoorpad, doel: Punt | null) => { plekOp: (langs: number) => PadPlek; midden: number };
  deuren: Deurdienst;
  /** Tekst op alle schermen; na een nieuwe regel komt de tweede, grotere regel. */
  zetScherm: (tekst: string) => void;
  /** Dezelfde vloeren en stoelen in de trein zelf (x langs, y boven het spoor, z opzij), voor wie meerijdt. */
  lokaal: Loopdeel;
  naarWereld: (plek: TreinPlek) => Plaats;
  naarTrein: (plek: Plaats) => TreinPlek;
  /** Kijkrichting in de wereld van een richting in de trein. */
  hoekInWereld: (langs: number, hoekInTrein: number) => number;
}

/** Laat detail alleen zien waar je dichtbij staat. */
function maakDetail(bocht: Spoorbocht, lengte: number, klein: THREE.Object3D[], stoelen: ReturnType<typeof maakStoelen>) {
  let vorige: number | null | undefined;
  return (ik: Plaats) => {
    const { langs, opzij } = bocht.naarTrein(ik);
    const vanTrein = Math.hypot(Math.max(0, -langs, langs - lengte), opzij);
    const hier = vanTrein < DICHTBIJ_M ? langs : null;
    if (vorige !== undefined && (hier === null ? vorige === null : vorige !== null && Math.abs(hier - vorige) < 2)) return;
    vorige = hier;
    stoelen.verdeel(hier);
    for (const deel of klein) deel.visible = hier !== null;
  };
}

/** Bouwt alle onderdelen en houdt ze samen op hun plek langs het spoor. */
function maakLichaam(trein: GeladenTrein, naam: string, basis: number) {
  const { lengte } = trein;
  const bocht = new Spoorbocht(lengte);
  const buiging = { bocht, deurstand: new THREE.Vector2() };
  const { delen, indeling, zetScherm } = bouwDelen(trein, buiging);
  const stoelen = maakStoelen(indeling.stoelen, buiging);
  const groep = new THREE.Group();
  groep.name = naam;
  const { huid, ...los } = delen;
  groep.add(...huid, ...Object.values(los), ...stoelen.delen);
  const bol = new THREE.Sphere(new THREE.Vector3(), lengte / 2 + 6);
  for (const deel of [...huid, ...Object.values(los), ...stoelen.delen]) {
    if (deel instanceof THREE.InstancedMesh) deel.boundingSphere = bol;
    deel.geometry.boundingSphere = bol;
  }
  return {
    groep, bocht, indeling, zetScherm,
    deurstand: buiging.deurstand,
    deurlampen: delen.deurlampen,
    toonDetail: maakDetail(bocht, lengte, [delen.klein, delen.schermen], stoelen),
    /** `plekOp` loopt van de neus naar achter. */
    leg(plekOp: (langs: number) => PadPlek) {
      bocht.leg(plekOp, basis + SPOOR_Y);
      groep.position.copy(bocht.nul);
      const midden = bocht.punten[Math.floor(bocht.punten.length / 2)]!;
      bol.center.set(midden.x, 2.5, midden.y);
    },
  };
}

/** Zoekt de stopplek op, met de neus naar het doel; `plekOp` loopt van voor naar achter. */
function stopplek(pad: Spoorpad, doel: Punt | null, lengte: number) {
  const midden = middenVanTrein(pad, lengte);
  const { dx, dz, x, z } = maakPadzoeker(pad.punten)(midden);
  const omkeren = doel !== null && (doel[0] - x) * dx + (doel[1] - z) * dz > 0;
  const plekOp = maakPadzoeker(omkeren ? [...pad.punten].reverse() : pad.punten);
  return { plekOp, midden: omkeren ? pad.lengte - midden : midden };
}

/**
 * De trein als één ding: buitenkant, deuren en binnenkant, stilstaand of rijdend. Plek van deuren, ramen en klassen komt
 * uit de tekening van NS; de inrichting is nagemaakt naar het type.
 */
export function bouwTreinwereld(trein: GeladenTrein, { kant = null, basis = 0, naam = 'trein' }: Opzet = {}): Treinwereld {
  const { lengte } = trein;
  const lichaam = maakLichaam(trein, naam, basis);
  const { groep, bocht, indeling, zetScherm } = lichaam;
  let zijde: Kant = kant;
  let rijdt = false;
  let gelegd = false;
  let wereld: Loopdeel | null = null;
  const deuren = maakDeurdienst(lichaam.deurstand, lichaam.deurlampen, () => rijdt, () => zijde);
  const loopdeel = (stelsel: Parameters<typeof maakLoopdeel>[0]) =>
    maakLoopdeel(stelsel, indeling, { kant: zijde, naam, open: () => !rijdt && deuren.stand >= 0.9 });
  const inWereld = () => (wereld ??= loopdeel(wereldstelsel(bocht)));
  let lokaal = loopdeel(TREINSTELSEL);
  function leg(plekOp: (langs: number) => PadPlek) {
    lichaam.leg(plekOp);
    wereld = null;
    gelegd = true;
  }

  return {
    groep, lengte, deuren, zetScherm,
    get kant() { return zijde; },
    get vloeren() { return inWereld().vloeren; },
    get hindernissen() { return inWereld().hindernissen; },
    get zitplekken() { return inWereld().zitplekken; },
    get lokaal() { return lokaal; },
    rijdt: () => rijdt,
    zetKant(nieuw) {
      zijde = nieuw;
      wereld = null;
      lokaal = loopdeel(TREINSTELSEL);
      deuren.toon();
    },
    zetOp(plekOp, neus) {
      const { x, z } = plekOp(neus);
      const verplaatst = Math.hypot(x - bocht.nul.x, z - bocht.nul.z) > 0.001;
      rijdt = gelegd && verplaatst;
      if (gelegd && !verplaatst) return;
      // Van voor naar achter gaat tegen de rijrichting in.
      leg((langs) => {
        const plek = plekOp(neus - langs);
        return { ...plek, dx: -plek.dx, dz: -plek.dz };
      });
    },
    parkeer(pad, doel) {
      const { plekOp, midden } = stopplek(pad, doel, lengte);
      leg((afstand) => plekOp(midden - lengte / 2 + afstand));
      rijdt = false;
      return { plekOp, midden };
    },
    naarWereld: (plek) => bocht.naarWereld(plek),
    naarTrein: (plek) => bocht.naarTrein(plek),
    hoekInWereld: (langs, hoek) => bocht.hoek(langs, [Math.sin(hoek), -Math.cos(hoek)]),
    beweegt: () => rijdt || deuren.bezig(),
    ververs(sec, ik) {
      deuren.stap(sec);
      lichaam.toonDetail(ik);
    },
    opruimen: () => ruimHelemaalOp(groep),
  };
}
