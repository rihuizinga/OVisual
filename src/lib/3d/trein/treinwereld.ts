import * as THREE from 'three';
import { ruimHelemaalOp } from '../omgeving/ruimOp';
import { maakPadzoeker, middenVanTrein, type PadPlek, type Punt, type Spoorpad } from '../spoor/spoorpad';
import { SPOOR_Y } from '../spoor/wereld';
import type { Plaats, Werelddeel } from '../wereld/typen';
import type { Bediening } from './bediening/bediening';
import { bouwBediening } from './bediening/bouwBediening';
import type { GeladenTrein } from './bouwTrein';
import type { Deurdienst } from './deurdienst';
import { kiesConducteursdeur, maakDeuren, type Conducteursdeur, type Deurstaat } from './deurplekken';
import { maakLoopdeel, TREINSTELSEL, wereldstelsel, type Loopdeel } from './loopvlakken';
import { bouwDelen } from './vorm/bouwDelen';
import { MAX_DEUREN } from './vorm/shaders';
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
  /** Welke kant hij op rijdt: 1 is met de neus voorop. Volgt uit `zetOp`; hiermee wissel je de lampen alvast bij het keren. */
  zetRichting: (richting: 1 | -1) => void;
  deuren: Deurdienst;
  /** Volgt `vertrekstand(nog)`. Geef de mensen mee die bij de trein lopen: een deur gaat niet dicht als er iemand in staat. */
  volgVertrek: (nog: number, mensen?: readonly Plaats[]) => void;
  /** De deur van de conducteur en waar die staat; null zonder perron. */
  conducteursdeur: Conducteursdeur | null;
  /** Alle deuren aan de perronkant met plek en stand van dit moment. */
  deurstaten: () => Deurstaat[];
  /** Nummer van de deur waar je op deze plek tussen zou komen, of null. */
  inDeuropening: (plek: Plaats) => number | null;
  /** Tekst op alle schermen; na een nieuwe regel komt de tweede, grotere regel. */
  zetScherm: (tekst: string) => void;
  /** Dezelfde vloeren en stoelen in de trein zelf (x langs, y boven het spoor, z opzij), voor wie meerijdt. */
  lokaal: Loopdeel;
  naarWereld: (plek: TreinPlek) => Plaats;
  naarTrein: (plek: Plaats) => TreinPlek;
  /** Kijkrichting in de wereld van een richting in de trein. */
  hoekInWereld: (langs: number, hoekInTrein: number) => number;
  /** Alles wat je kunt aanraken, voor de knop van de wereld. */
  bedienbaar: Bediening['bedienbaar'];
  /** Toiletten voor reizigers en schoonmakers: innemen, gebruiken, verlaten en schoonmaken. */
  toiletten: Bediening['toiletten'];
  /** Laat de prullenbakken meedoen met het afval van de wereld; `wie` is de speler. */
  koppelAfval: Bediening['koppelAfval'];
  /** Hoor wat er gebruikt wordt en waar, voor het geluid. Geeft terug hoe je stopt met luisteren. */
  bijGebeurtenis: Bediening['bijGebeurtenis'];
  /** Iemand wil op de wc gaan zitten: de wereld zet het personage neer en houdt het beeld buiten. */
  bijZitten: Bediening['bijZitten'];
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
  const buiging = {
    bocht, deuren: Array.from({ length: MAX_DEUREN }, () => new THREE.Vector2()), perronkant: new THREE.Vector2(), richting: { value: 1 },
  };
  const { delen, indeling, zetScherm, cabines, coupe } = bouwDelen(trein, buiging);
  const eigenDeur = kiesConducteursdeur(indeling.deuren, lengte);
  const stoelen = maakStoelen(indeling.stoelen, buiging);
  const groep = new THREE.Group();
  groep.name = naam;
  // Eén tik op de trein raakt de hele trein; de losse delen tellen niet mee.
  groep.raycast = (straal, geraakt) => {
    const afstand = bocht.raak(straal.ray);
    if (afstand !== null) geraakt.push({ distance: afstand, point: straal.ray.at(afstand, new THREE.Vector3()), object: groep });
  };
  const { huid, ...los } = delen;
  groep.add(...huid, ...Object.values(los), ...stoelen.delen);
  const bol = new THREE.Sphere(new THREE.Vector3(), lengte / 2 + 6);
  for (const deel of [...huid, ...Object.values(los), ...stoelen.delen]) {
    if (deel instanceof THREE.InstancedMesh) deel.boundingSphere = bol;
    deel.geometry.boundingSphere = bol;
  }
  return {
    groep, bocht, indeling, zetScherm, eigenDeur, buiging, cabines, coupe, bol, klein: delen.klein,
    deurbeeld: { deuren: buiging.deuren, lampen: delen.deurlampen, perron: buiging.perronkant },
    richting: buiging.richting,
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

/** Houdt bij waar de trein ligt en of hij rijdt. `bijLeggen` laat weten dat plekken in de wereld veranderd zijn. */
function maakLigging({ bocht, leg, richting }: ReturnType<typeof maakLichaam>, lengte: number, bijLeggen: () => void) {
  let rijdt = false;
  let gelegd = false;
  function legNeer(plekOp: (langs: number) => PadPlek) {
    leg(plekOp);
    gelegd = true;
    bijLeggen();
  }
  return {
    rijdt: () => rijdt,
    zetOp(plekOp: (langs: number) => PadPlek, neus: number) {
      const { x, z } = plekOp(neus);
      const verplaatst = Math.hypot(x - bocht.nul.x, z - bocht.nul.z) > 0.001;
      rijdt = gelegd && verplaatst;
      if (gelegd && !verplaatst) return;
      if (rijdt) richting.value = bocht.vooruit(x, z) ? 1 : -1;
      // Van voor naar achter gaat tegen de rijrichting in.
      legNeer((langs) => {
        const plek = plekOp(neus - langs);
        return { ...plek, dx: -plek.dx, dz: -plek.dz };
      });
    },
    parkeer(pad: Spoorpad, doel: Punt | null) {
      const { plekOp, midden } = stopplek(pad, doel, lengte);
      legNeer((afstand) => plekOp(midden - lengte / 2 + afstand));
      rijdt = false;
      richting.value = 1;
      return { plekOp, midden };
    },
  };
}

/** Hangt alle bewegende spullen in de trein. */
function voegBedieningToe(
  lichaam: ReturnType<typeof maakLichaam>, naam: string, deuren: Deurdienst, rijdt: () => boolean, kant: () => Kant,
) {
  const bediening = bouwBediening({
    ...lichaam, naam, vloeren: lichaam.indeling.vloeren,
    deuren: { kant, rijdt, vrij: deuren.vrij, isOpen: (deur) => deuren.bij(deur).stand > 0.5, open: (deur) => void deuren.openDeur(deur) },
  });
  for (const beeld of [bediening.beeld, bediening.water]) beeld.geometry.boundingSphere = lichaam.bol;
  lichaam.groep.add(bediening.beeld, bediening.water);
  return bediening;
}

/** Het deel van de bediening dat de wereld zelf gebruikt. */
const voorWereld = ({ bedienbaar, toiletten, koppelAfval, bijGebeurtenis, bijZitten }: Bediening) =>
  ({ bedienbaar, toiletten, koppelAfval, bijGebeurtenis, bijZitten });

/**
 * De trein als één ding: buitenkant, deuren en binnenkant, stilstaand of rijdend. Plek van deuren, ramen en klassen komt
 * uit de tekening van NS; de inrichting is nagemaakt naar het type.
 */
export function bouwTreinwereld(trein: GeladenTrein, { kant = null, basis = 0, naam = 'trein' }: Opzet = {}): Treinwereld {
  const { lengte } = trein;
  const lichaam = maakLichaam(trein, naam, basis);
  const { groep, bocht, indeling, zetScherm } = lichaam;
  let zijde: Kant = kant;
  let wereld: Loopdeel | null = null;
  const ligging = maakLigging(lichaam, lengte, () => (wereld = null));
  const deurdeel = maakDeuren(
    { bocht, deuren: indeling.deuren, eigen: lichaam.eigenDeur, beeld: lichaam.deurbeeld, naam }, ligging.rijdt, () => zijde,
  );
  const deuren = deurdeel.dienst;
  const bediening = voegBedieningToe(lichaam, naam, deuren, ligging.rijdt, () => zijde);
  const loopdeel = (stelsel: Parameters<typeof maakLoopdeel>[0]) =>
    maakLoopdeel(stelsel, indeling, { kant: zijde, naam, open: deurdeel.open, toiletOpen: bediening.toiletOpen });
  const inWereld = () => (wereld ??= loopdeel(wereldstelsel(bocht)));
  let lokaal = loopdeel(TREINSTELSEL);

  return {
    groep, lengte, deuren, zetScherm,
    get kant() { return zijde; },
    get vloeren() { return inWereld().vloeren; },
    get hindernissen() { return inWereld().hindernissen; },
    get zitplekken() { return inWereld().zitplekken; },
    get lokaal() { return lokaal; },
    get conducteursdeur() { return deurdeel.conducteursdeur(); },
    deurstaten: deurdeel.deurstaten,
    inDeuropening: deurdeel.inDeuropening,
    volgVertrek(nog, mensen) {
      if (mensen) bediening.zetMensen(mensen);
      deurdeel.volgVertrek(nog, mensen);
    },
    ...voorWereld(bediening),
    rijdt: ligging.rijdt,
    zetRichting: (richting) => void (lichaam.richting.value = richting),
    zetOp: ligging.zetOp,
    parkeer: ligging.parkeer,
    zetKant(nieuw) {
      zijde = nieuw;
      wereld = null;
      lokaal = loopdeel(TREINSTELSEL);
      deuren.toon();
    },
    naarWereld: (plek) => bocht.naarWereld(plek),
    naarTrein: (plek) => bocht.naarTrein(plek),
    hoekInWereld: (langs, hoek) => bocht.hoek(langs, [Math.sin(hoek), -Math.cos(hoek)]),
    beweegt: () => ligging.rijdt() || deuren.bezig() || bediening.bezig(),
    ververs(sec, ik) {
      deuren.stap(sec);
      bediening.stap(sec, ik);
      lichaam.toonDetail(ik);
      bediening.beeld.visible = lichaam.klein.visible;
    },
    opruimen() {
      bediening.opruimen();
      ruimHelemaalOp(groep);
    },
  };
}
