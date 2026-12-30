import * as THREE from 'three';
import type { GeplaatsteStalling } from '../fiets';
import { maakDweilplekken } from './basis/dweilplekken';
import { magBewegen } from '@/lib/beweging';
import { seizoen } from '@/lib/tijd/seizoen';
import type { Plattegrond, Voorziening } from '@/services/ov/types';
import { voltooi, type Werk } from '../navigatie/werk';
import type { Materialen } from '../spoor/materialen';
import type { Punt } from '../spoor/spoorpad';
import { PERRON_Y } from '../spoor/wereld';
import { bouwAlgemeen } from './algemeen/bouwAlgemeen';
import { VOORHALLEN } from './algemeen/voorhal/voorhallen';
import { maakStationsmaterialen, type Stationsmaterialen } from './basis/materialen';
import type { Stelsel } from './basis/stelsel';
import { bouwDelft } from './delft/bouwDelft';
import { kiesIdentiteit } from './identiteit';
import type { Deurwerk } from './bewegend/deuren';
import type { Halborden } from './bewegend/halborden';
import type { Schermen } from './bewegend/schermen';
import type { Stationswinkel, UitgewerktStation, Vertrekregel } from './typen';
import { maakZicht, type Lagen, type Zicht } from './zicht/maakZicht';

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
  /**
   * Poortjes blijven dicht tot iemand incheckt. Zet dit aan zodra lopers `metKaart` meekrijgen en `maakPoorten` de `poorten` van
   * het station gebruikt. Zonder deze keuze gaan ze open voor wie in de buurt komt, zoals eerst.
   */
  poortjesDicht?: boolean;
  /** Voor versiering bij de tijd van het jaar; standaard nu. */
  datum?: Date;
  /** Versiering staat stil. Standaard wat het toestel vraagt. */
  rustig?: boolean;
  /** Hoort waarom een station uit de kaart nog niet te lopen is; het antwoord is dan null. */
  meldReden?: (reden: string) => void;
}

function zetOpPlek({ boven, onder, gelaagd }: Lagen, { draai, oorsprong: [x, z] }: Stelsel): THREE.Group {
  const groep = new THREE.Group().add(boven, onder, ...gelaagd.map(({ mesh }) => mesh));
  groep.rotation.y = draai;
  groep.position.set(x, 0, z);
  return groep;
}

const wilRust = () => typeof matchMedia === 'function' && !magBewegen();

/** Zo weten de deuren wie eraan komt, behalve de speler: die volgen ze zelf. */
const voorMensen = ({ open, zetMensen }: Deurwerk) => ({ openDeur: open, zetMensen });

/**
 * Bouwt een heel station als onderdeel van de wereld: straat, hal en perrons in één doorlopende ruimte.
 * Geeft null voor een station dat nog niet is uitgewerkt; met `algemeen` alleen als de kaart te weinig weet. Toon dan het gewone station.
 */
export function bouwStationswereld(plattegrond: Plattegrond, code: string, opties?: Opties): UitgewerktStation | null {
  return voltooi(werkStationswereld(plattegrond, code, opties));
}

/** Wat alleen sommige stations hebben. */
const NIETS = {
  stalling: undefined, piano: undefined, informatie: undefined, gemeente: undefined, fietswinkel: undefined, gemist: undefined,
  halborden: undefined, openlucht: [],
};

/**
 * Hetzelfde station in kleine hapjes, zodat het beeld niet stilvalt: roep elk beeld een paar keer `next()` aan tot het klaar is.
 * Stop je halverwege, gooi het werk dan gewoon weg; er staat nog niets in beeld.
 */
export function* werkStationswereld(
  plattegrond: Plattegrond,
  code: string,
  {
    voorzieningen = [], eigenInrichting, algemeen = false, poortjesDicht = false, meldReden, datum = new Date(), rustig = wilRust(),
  }: Opties = {},
): Werk<UitgewerktStation | null> {
  if (code !== 'DT' && !algemeen) return null;
  const identiteit = kiesIdentiteit(code, plattegrond);
  const materialen = maakStationsmaterialen(identiteit);
  const stof = { plattegrond, identiteit, materialen, voorzieningen, eigenInrichting, poortjesDicht, seizoen: seizoen(datum), rustig };
  const deel = code === 'DT' ? yield* bouwDelft(stof) : yield* bouwAlgemeen({ ...stof, meldReden, voorhal: VOORHALLEN[code] });
  if (!deel) return ruimMaterialenOp(materialen);
  const { plaats, schermen, deurwerk, gaten, vervangt, sporen } = deel;
  const zicht: Zicht = deel.zicht;
  const { stalling, piano, informatie, gemeente, fietswinkel, gemist, halborden, openlucht } = { ...NIETS, ...deel };
  const { stelsel } = plaats;
  const { lagen, ververs } = yield* plaats.bouw(zicht.diep?.grens);
  const vloerplekken = yield* maakDweilplekken(stelsel, plaats.vloeren, plaats.hindernissen);
  const groep = zetOpPlek(lagen, stelsel);
  const kies = maakZicht(lagen, zicht, plaats.bewegers);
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
    poorten: deel.poorten,
    bakken: plaats.bakken,
    ...(stalling && { stalling }), ...(piano && { piano }), ...(informatie && { informatie }),
    ...(gemeente && { gemeente }), ...(fietswinkel && { fietswinkel }), ...(gemist && { gemist }),
    vloerplekken,
    bijGebeurtenis(luister) {
      plaats.luisteraars.add(luister);
      return () => void plaats.luisteraars.delete(luister);
    },
    ...inWereld(stelsel, { gaten, vervangt, sporen, openlucht }),
    basis: deel.y - PERRON_Y,
    ...voorMensen(deurwerk),
    ...voorBorden(schermen, halborden),
    zetLampen(sterkte) {
      [materialen.licht.hal.value, materialen.licht.dag.value] = [0.42 + 0.3 * sterkte, 1 - sterkte];
    },
    ververs(sec, ik) {
      const [x, z] = stelsel.naarLokaal([ik.x, ik.z]);
      const hier = { x, y: ik.y, z };
      const beeld = kies(hier);
      for (const doe of ververs) doe(hier, beeld);
      for (const beweger of plaats.bewegers) if (beweger.altijd || lagen[beweger.laag].visible) beweger.ververs(sec, hier);
    },
    beweegt: () => plaats.bewegers.length > 0,
    opruimen: () => ruimAllesOp(groep, stalling),
  };
}

/** Vertrektijden voor alle borden; het scherm met de trams hangt niet op elk station. */
const voorBorden = (schermen: Schermen, halborden?: Halborden) => ({
  zetVertrekken(regels: readonly Vertrekregel[]) {
    schermen.zetVertrekken(regels);
    halborden?.zetTreinen(regels);
  },
  ...(halborden && { zetTrams: halborden.zetTrams }),
});

function ruimMaterialenOp(materialen: Stationsmaterialen): null {
  for (const materiaal of Object.values(materialen)) if (materiaal instanceof THREE.Material) materiaal.dispose();
  return null;
}

type Lijnen = Record<'gaten' | 'vervangt' | 'sporen' | 'openlucht', readonly (readonly Punt[])[]>;

/** Omtrekken en lijnen van het station, omgerekend naar meters in de wereld. */
function inWereld({ naarWereld }: Stelsel, { gaten, vervangt, sporen, openlucht }: Lijnen) {
  const zet = (lijnen: readonly (readonly Punt[])[]) => lijnen.map((lijn) => lijn.map(([v, u]) => naarWereld(v, u)));
  return { gaten: zet(gaten), vervangt: zet(vervangt), sporen: zet(sporen), openlucht: zet(openlucht) };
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
