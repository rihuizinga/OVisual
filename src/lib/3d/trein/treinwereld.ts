import * as THREE from 'three';
import { laatLos } from '../omgeving/loslaten';
import { ruimHelemaalOp } from '../omgeving/ruimOp';
import { maakPadzoeker, middenVanTrein, type PadPlek, type Punt, type Spoorpad } from '../spoor/spoorpad';
import { SPOOR_Y } from '../spoor/wereld';
import type { Plaats, Werelddeel } from '../wereld/typen';
import type { Aanwezige, Bediening } from './bediening/bediening';
import { bouwBediening } from './bediening/bouwBediening';
import type { GeladenTrein } from './bouwTrein';
import { maakDetail } from './dichtbij';
import type { Deurdienst } from './deurdienst';
import { kiesConducteursdeur, maakDeuren, type Conducteursdeur, type Deurstaat } from './deurplekken';
import { maakZitters, type Zitters, type Zittersopzet } from './reizigers/maakZitters';
import type { Passagier } from './reizigers/passagier';
import { maakLoopdeel, TREINSTELSEL, wereldstelsel, type Loopdeel, type Stelsel } from './loopvlakken';
import { maakBinnenruimte, maakStoelruimte } from './plan/binnenruimte';
import { maakRuitspiegel, type Ruitspiegel } from './ruitspiegel';
import type { Ritscherm } from './scherm/ritscherm';
import { bouwDelen } from './vorm/bouwDelen';
import { MAX_DEUREN } from './vorm/shaders';
import { Spoorbocht, type TreinPlek } from './vorm/spoorbocht';
import { maakStoelen } from './vorm/stoelen';

export type Kant = 1 | -1 | null;

interface Opzet {
  /** Kant van het perron: 1 is rechts als je van de voorkant naar achteren kijkt. Null als er geen perron is. */
  kant?: Kant;
  /** Hoogte van de verdieping waar het spoor op ligt; in Delft onder de straat. */
  basis?: number;
  /** Komt voor de namen van vloeren en stoelen, uniek per trein. */
  naam?: string;
  /** Zet mensen op een deel van de stoelen; die stoelen zijn dan bezet. Zonder dit is de trein leeg. */
  zitters?: Zittersopzet;
}

export interface Treinwereld extends Werelddeel, Loopdeel {
  /**
   * Elk beeld aan te roepen, met iedereen in of bij de trein. De lijst geldt alleen voor dit beeld: wie weg is, houdt geen deur
   * of toilet meer bezet. Geef een toiletbezoeker dezelfde `wie` als bij `bezoek`.
   */
  ververs: (sec: number, ik: Plaats, mensen?: readonly Aanwezige[]) => void;
  beweegt: () => boolean;
  lengte: number;
  kant: Kant;
  zetKant: (kant: Kant) => void;
  /** Het spiegelbeeld van de coupé, voor in een donkere tunnel. */
  ruiten: Pick<Ruitspiegel, 'stap' | 'uit'>;
  /** Rijdt de trein nu? Dan zijn de deuren dicht. Volgt vanzelf uit `zetOp`. */
  rijdt: () => boolean;
  /** Zet de trein ergens op de baan; elk beeld aan te roepen. `neus` is de voorkant, de trein staat daarachter. */
  zetOp: (plekOp: (langs: number) => PadPlek, neus: number) => void;
  /**
   * Als `zetOp`, maar voor een trein die op zijn plek blijft terwijl de wereld eronderdoor schuift: hij rijdt dan altijd.
   * `plekOp` loopt van de neus naar achter.
   */
  zetOnderweg: (plekOp: (langs: number) => PadPlek) => void;
  /** Hoogte van de verdieping; verandert als de trein een ander station in rijdt. */
  zetBasis: (basis: number) => void;
  /** Vloeren, hindernissen en stoelen in eigen maten, bijvoorbeeld recht. */
  loopdeelIn: (stelsel: Stelsel) => Loopdeel;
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
  /** Zet de reisinformatie op alle schermen. Met alleen tekst komt na een nieuwe regel de tweede, grotere regel. */
  zetScherm: (scherm: Ritscherm | string) => void;
  /** Wat er nu op de schermen staat, om voor te lezen. */
  schermInWoorden: () => string;
  /** Dezelfde vloeren en stoelen in de trein zelf (x langs, y boven het spoor, z opzij), voor wie meerijdt. */
  lokaal: Loopdeel;
  naarWereld: (plek: TreinPlek) => Plaats;
  naarTrein: (plek: Plaats) => TreinPlek;
  /** Is dit vrije lucht in de trein, dus niet in of achter een wand, dek of plafond? */
  vrijBinnen: (plek: TreinPlek) => boolean;
  /** Is deze plek in een stoel? */
  inStoel: (plek: TreinPlek) => boolean;
  /** Kijkrichting in de wereld van een richting in de trein. */
  hoekInWereld: (langs: number, hoekInTrein: number) => number;
  /** Wie er vlak bij je op een stoel zit; leeg als het laden nog bezig is. */
  passagiers: () => readonly Passagier[];
  /** Neemt iemand over die net is ingestapt: die zoekt zelf een stoel en rijdt de hele rit mee. */
  neemMee: Zitters['neemMee'];
  /** De conducteur als hij onderweg in de trein is; null bij een trein zonder mensen. */
  conducteur: Zitters['conducteur'] | null;
  /** Zoekt er nog iemand een stoel? */
  zoektStoel: () => boolean;
  /** Wie er op het volgende station uit gaat; null bij een trein zonder mensen. */
  uitstap: Zitters['uitstap'] | null;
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

/** Bouwt alle onderdelen en houdt ze samen op hun plek langs het spoor. */
function maakLichaam(trein: GeladenTrein, naam: string, begin: number) {
  let basis = begin;
  const { lengte } = trein;
  const bocht = new Spoorbocht(lengte);
  const spiegel: Ruitspiegel = maakRuitspiegel(() => delen.glas);
  const buiging = {
    bocht, deuren: Array.from({ length: MAX_DEUREN }, () => new THREE.Vector2()), perronkant: new THREE.Vector2(), richting: { value: 1 },
    spiegel: spiegel.uniforms,
  };
  const { delen, indeling, cabines, coupe, binnendelen, ...scherm } = bouwDelen(trein, buiging);
  const eigenDeur = kiesConducteursdeur(indeling.deuren, lengte, indeling.rolstoel);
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
    // Een trein is zo'n vijftien megabyte aan vormen, en die verandert daarna niet meer.
    laatLos(deel.geometry);
  }
  return {
    groep, bocht, indeling, scherm, spiegel, eigenDeur, buiging, cabines, coupe, bol, vrijBinnen: maakBinnenruimte(binnendelen),
    deurbeeld: { deuren: buiging.deuren, lampen: delen.deurlampen, perron: buiging.perronkant },
    richting: buiging.richting,
    detail: maakDetail(bocht, lengte, [delen.klein, delen.schermen], stoelen.verdeel),
    zetBasis: (nieuw: number) => void (basis = nieuw),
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
    zetOnderweg(plekOp: (langs: number) => PadPlek) {
      legNeer(plekOp);
      rijdt = true;
      richting.value = 1;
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
  lichaam.detail.voegToe(bediening.beeld);
  return bediening;
}

function voegZittersToe({ groep, bocht, indeling }: ReturnType<typeof maakLichaam>, opzet: Zittersopzet, lokaal: () => Loopdeel) {
  const zitters = maakZitters(bocht, { ...indeling, lokaal }, opzet);
  groep.add(zitters.groep);
  return zitters;
}

/** Het deel van de bediening dat de wereld zelf gebruikt, en wie er op de stoelen zit. */
const voorWereld = ({ bedienbaar, toiletten, koppelAfval, bijGebeurtenis, bijZitten }: Bediening, mensen?: Zitters) =>
  ({
    bedienbaar, toiletten, koppelAfval, bijGebeurtenis, bijZitten,
    passagiers: () => mensen?.passagiers() ?? [], neemMee: mensen?.neemMee ?? (() => null),
    conducteur: mensen?.conducteur ?? null, uitstap: mensen?.uitstap ?? null, zoektStoel: () => mensen?.loopt() ?? false,
  });

/**
 * De trein als één ding: buitenkant, deuren en binnenkant, stilstaand of rijdend. Plek van deuren, ramen en klassen komt
 * uit de tekening van NS; de inrichting is nagemaakt naar het type.
 */
export function bouwTreinwereld(trein: GeladenTrein, { kant = null, basis = 0, naam = 'trein', zitters }: Opzet = {}): Treinwereld {
  const { lengte } = trein;
  const lichaam = maakLichaam(trein, naam, basis);
  const { groep, bocht, indeling, scherm } = lichaam;
  const mensen: Zitters | undefined = zitters && voegZittersToe(lichaam, zitters, () => lokaal);
  let zijde: Kant = kant;
  let wereld: Loopdeel | null = null;
  const ligging = maakLigging(lichaam, lengte, () => (wereld = null));
  const deurdeel = maakDeuren(
    { bocht, deuren: indeling.deuren, eigen: lichaam.eigenDeur, beeld: lichaam.deurbeeld, naam }, ligging.rijdt, () => zijde,
  );
  const deuren = deurdeel.dienst;
  const bediening = voegBedieningToe(lichaam, naam, deuren, ligging.rijdt, () => zijde);
  const loopdeel = (stelsel: Stelsel): Loopdeel =>
    maakLoopdeel(stelsel, indeling, {
      kant: zijde, naam, open: deurdeel.open, toiletOpen: bediening.toiletOpen, bezet: mensen?.bezet, bijStoel: bediening.bijStoel,
    });
  const inWereld = () => (wereld ??= loopdeel(wereldstelsel(bocht)));
  let lokaal = loopdeel(TREINSTELSEL);

  return {
    groep, lengte, deuren, ...scherm, ruiten: lichaam.spiegel, vrijBinnen: lichaam.vrijBinnen, inStoel: maakStoelruimte(indeling.stoelen),
    get kant() { return zijde; },
    get vloeren() { return inWereld().vloeren; },
    get hindernissen() { return inWereld().hindernissen; },
    get zitplekken() { return inWereld().zitplekken; },
    get rolstoelplekken() { return inWereld().rolstoelplekken; },
    get lokaal() { return lokaal; },
    get conducteursdeur() { return deurdeel.conducteursdeur(); },
    deurstaten: deurdeel.deurstaten,
    inDeuropening: deurdeel.inDeuropening,
    volgVertrek: deurdeel.volgVertrek,
    ...voorWereld(bediening, mensen),
    rijdt: ligging.rijdt, zetBasis: lichaam.zetBasis,
    zetRichting: (richting) => void (lichaam.richting.value = richting),
    zetOp: ligging.zetOp, zetOnderweg: ligging.zetOnderweg, parkeer: ligging.parkeer,
    loopdeelIn: loopdeel,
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
    ververs(sec, ik, anderen = []) {
      deurdeel.stap(sec, [ik, ...anderen]);
      bediening.stap(sec, ik, anderen);
      lichaam.detail.toon(ik);
      mensen?.ververs(sec, ik);
    },
    opruimen() {
      lichaam.spiegel.opruimen();
      bediening.opruimen();
      mensen?.opruimen();
      ruimHelemaalOp(groep);
    },
  };
}
