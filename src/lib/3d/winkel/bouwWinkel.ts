import * as THREE from 'three';
import type { Bon } from '@/lib/winkel/kassa';
import { Winkelstaat, type Dienst, type Klank } from '@/lib/winkel/winkelstaat';
import type { Plaats } from '../wereld/typen';
import { maakBedienbaar } from './bediening/bedienbaar';
import { maakBeurt } from './bediening/beurt';
import { maakBezoek, maakIngang } from './bediening/bezoek';
import { maakBereidbeeld } from './beweging/bereidbeeld';
import { maakBonbeeld } from './beweging/bonbeeld';
import { maakDeurbeeld, type Blad } from './beweging/deuren';
import { inUitgang, maakPoortjes } from './beweging/poortjes';
import { maakSchermen } from './beweging/schermen';
import { maakIndelingRustig, type Winkelmaat } from './indeling';
import type { Winkelsoort } from './indeling/typen';
import { leenProductvel } from './product/productvel';
import { maakLosProduct, maakSchappen } from './product/schappen';
import { bouwVast, VER_M } from './vorm/bouwVast';
import { laatLos, maakScherpte } from './vorm/scherpte';
import { maakRuiten } from './vorm/ruiten';
import { maakWijzers } from './beweging/wijzers';
import { alleenInBeeld } from './vorm/inBeeld';
import { maakSpit } from './vorm/grill/spit';
import { maakWinkellicht, volgOog } from './vorm/verf';
import { maakAf, type Werk } from './werk';

/** Zo heet de speler in de boekhouding van de winkel. */
export const IK = 'ik';
/** Uit zoveel van de vakken heeft al iemand iets gepakt: een winkel is nooit helemaal vol. */
const AL_GEKOCHT = 0.45;

const TINTEN: Record<Winkelsoort, string> = {
  supermarkt: '#0b7fc1', kiosk: '#c8322b', koffie: '#1f6f5c', snacks: '#d9480f', bakker: '#b5762c', grill: '#d9591c', winkel: '#5a4a8a',
  perronkiosk: '#e23218',
};

export interface Winkelopties extends Winkelmaat {
  /** De echte naam, zoals die ook op de pui staat. */
  naam: string;
  toeval: () => number;
  /** De kleur van de luifel; binnen komt die terug op borden, schermen en banden. */
  tint?: string;
  /** Betaald en nu van diegene. Zonder bon gaat het om iets dat al betaald was en nu klaarstond. */
  bijGekocht?: (wie: string, producten: readonly string[], bon: Bon | null) => void;
  /** Diegene stopt het bonnetje in de tas. */
  bijBonnetje?: (wie: string) => void;
  /** Hoeveel er nog in de tas van de speler past; geef `tas.ruimte`. */
  tasruimte: () => number;
  bijKlank?: (klank: Klank, bron: string) => void;
  /** Personeel zegt nu iets tegen deze persoon; kies de zin met `kiesDienstzin`. */
  bijDienst?: (actie: Dienst, wie: string) => void;
  /** Eén zin voor de speler, in gewone taal. */
  bijMelding?: (tekst: string) => void;
}

/** Afstand tot de winkelruimte; binnen is dat nul. */
export const verVan = ({ breed, diep }: Pick<Winkelmaat, 'breed' | 'diep'>, { x, y, z }: Plaats) =>
  Math.hypot(Math.max(0, Math.abs(x) - breed / 2), y, Math.max(0, z, -diep - z));

/** `sterkte` en `bereik` passen bij een `PointLight` met verval 1, net als de perronlampen. */
export interface Winkellamp extends Plaats {
  kleur: string;
  sterkte: number;
  bereik: number;
}

/** De plattegrond en de boekhouding: alles wat een winkel weet, zonder beeld. */
function* maakZaak(opties: Winkelopties) {
  const { bijGekocht, bijBonnetje, bijKlank, bijDienst, tasruimte } = opties;
  const indeling = yield* maakIndelingRustig(opties, opties.toeval, { ingang: () => ingang.open(), uitgang: () => staat.poortOpen() });
  const staat: Winkelstaat = new Winkelstaat({
    vakken: indeling.vakken.map(({ id, product, ruimte, deur, luik }) => {
      const weg = opties.toeval() < AL_GEKOCHT ? Math.floor(ruimte * 0.38 * opties.toeval()) : 0;
      return { id, product, ruimte, deur, weg, ...(luik && { luik }) };
    }),
    deuren: indeling.deuren.map(({ id }) => id),
    kassas: indeling.plekken.kassa.map((_, i) => `kassa-${i}`),
    poort: indeling.sluis !== null,
    rijplekken: indeling.plekken.rij.length,
    bijGekocht: (wie, bon, mee) => bijGekocht?.(wie, mee, bon),
    bijOpgehaald: (wie, product) => bijGekocht?.(wie, [product], null),
    tasruimte: (wie) => (wie === IK ? tasruimte() : Infinity),
    bediend: !indeling.zelfscan,
    ...(bijBonnetje && { bijBonnetje }),
    ...(bijKlank && { bijKlank }),
    ...(bijDienst && { bijDienst }),
  });
  const ingang = maakIngang(indeling.sluis, () => staat.dingen(IK).length > 0);
  return { indeling, staat, ingang };
}

type Zaak = ReturnType<typeof maakZaak> extends Werk<infer T> ? T : never;

/** Lampen voor wie in de winkel staat; de winkel zelf heeft die niet nodig. Eén per zes meter, onder het plafond. */
function maakLampplekken({ breed, diep, hoog, soort }: Winkelmaat): Winkellamp[] {
  if (soort === 'snacks') return [];
  const [langs, dwars] = breed >= diep ? [breed, diep] : [diep, breed];
  const aantal = Math.max(1, Math.round(langs / 6));
  return Array.from({ length: aantal }, (_, i) => {
    const op = ((i + 0.5) / aantal) * langs;
    const plek = breed >= diep ? { x: op - breed / 2, z: -dwars / 2 } : { x: 0, z: -op };
    return { ...plek, y: hoog - 0.5, kleur: '#fff4e2', sterkte: 5, bereik: 9 };
  });
}

const maakBladen = ({ soort, deuren }: Zaak['indeling'], { deuren: staat }: Winkelstaat): Blad[] => deuren.map((deur) => ({
  ...deur, soort: soort === 'snacks' ? 'luik' : 'koel', stand: () => staat.stand(deur.id), damp: () => staat.damp(deur.id),
}));

interface Zaakbeeld {
  groep: THREE.Group;
  /** Geeft terug of er iets bewoog. */
  ververs: (sec: number, ik: Plaats, mensen: readonly Plaats[]) => boolean;
  /** Uit beeld: de plaatjes gaan van de grafische kaart tot je weer kijkt. */
  laatLos: () => void;
  opruimen: () => void;
}

/** Wat alleen van dichtbij te zien is, bij elkaar. Begint onzichtbaar. */
function bundel(delen: readonly (THREE.Object3D | null | undefined)[]) {
  const groep = new THREE.Group();
  groep.visible = false;
  for (const deel of delen) if (deel) groep.add(deel);
  return groep;
}

/** Alles wat je ziet. */
function* tekenZaak({ indeling, staat, ingang }: Zaak, naam: string, tint: string): Werk<Zaakbeeld> {
  const { sluis } = indeling;
  const producten = yield* leenProductvel();
  const licht = maakWinkellicht(indeling);
  const groep = new THREE.Group();
  const vast = yield* bouwVast({ indeling, naam, tint, licht });
  yield;
  volgOog(licht, vast.vloer, groep);
  vast.vloer.renderOrder = -1;
  const schappen = yield* maakSchappen(indeling.vakken, staat.voorraad, producten, licht);
  yield;
  const poortjes = sluis && maakPoortjes(sluis, () => staat.poortOpen());
  const deuren = maakDeurbeeld([...maakBladen(indeling, staat), ...(poortjes?.bladen ?? [])], maakRuiten(indeling), vast.vel, licht);
  yield;
  const schermen = maakSchermen({ indeling, staat, tint, naam, wie: IK });
  const bonnen = maakBonbeeld(indeling, staat, naam);
  const bereid = maakBereidbeeld(indeling, staat.bereiding, (id) => maakLosProduct(id, producten, licht));
  const [wijzers, spit] = [maakWijzers(indeling), maakSpit(indeling, vast.vel, licht)];
  const dichtbij = bundel([deuren?.groep, bereid?.groep, bonnen?.mesh, schermen?.mesh, wijzers?.mesh, spit?.mesh]);
  groep.add(vast.groep, schappen.groep, dichtbij);
  alleenInBeeld(groep, indeling);
  const scherpte = maakScherpte(vast.vel);
  yield* scherpte.begin();
  // Een winkel waar je nog niet bij was, begint zoals van ver.
  let wasVer = true;
  vast.zetVer(Infinity);

  return {
    groep,
    ververs(sec, ik, mensen) {
      const meter = verVan(indeling, ik);
      const ver = meter > VER_M;
      dichtbij.visible = !ver;
      vast.zetVer(meter);
      for (const vel of [scherpte, producten]) vel.volg(meter);
      if (ver && !wasVer) for (const deel of [dichtbij, vast.fijn]) laatLos(deel, vast.vel.kaart);
      wasVer = ver;
      const anders = schappen.ververs(ver ? null : ik);
      if (ver) return anders;
      const [poort, maakt] = [poortjes?.ververs(sec, ingang.open() ? [ik, ...mensen] : mensen), bereid?.ververs(sec)];
      deuren?.ververs();
      schermen?.ververs();
      wijzers?.ververs();
      spit?.ververs(sec);
      const rolt = bonnen?.ververs(sec);
      return Boolean(poort || maakt || rolt) || anders;
    },
    laatLos: () => laatLos(groep, producten.vel.kaart),
    opruimen() {
      groep.removeFromParent();
      groep.traverse((deel) => {
        if (!(deel instanceof THREE.Mesh || deel instanceof THREE.Points)) return;
        const verf = deel.material as THREE.MeshBasicMaterial;
        if (verf.map && verf.map !== producten.vel.kaart) verf.map.dispose();
        verf.dispose();
        deel.geometry.dispose();
        if (deel instanceof THREE.InstancedMesh) deel.dispose();
      });
      producten.opruimen();
    },
  };
}

/**
 * Bouwt alles in een winkel: vloer, wanden, spullen en kassa's. De open voorkant ligt op z = 0, naar binnen is -z en x = 0 is het midden.
 * Gebruik `plaatsWinkel` om hem in de wereld te zetten.
 */
export const bouwWinkel = (opties: Winkelopties) => maakAf(bouwWinkelRustig(opties));

/** Hetzelfde in stukjes van een paar milliseconden, voor wie ondertussen doorloopt. */
export function* bouwWinkelRustig(opties: Winkelopties) {
  const zaak = yield* maakZaak(opties);
  yield;
  const { indeling, staat, ingang } = zaak;
  const { plekken, vloeren, hindernissen, zitplekken, zelfscan, kaart, vakken, sluis } = indeling;
  const beeld = yield* tekenZaak(zaak, opties.naam, opties.tint ?? TINTEN[opties.soort]);
  const bezoek = maakBezoek(indeling, staat, IK, opties);
  const beurt = maakBeurt(plekken, staat, IK, !zelfscan);
  let beweegt = true;
  return {
    groep: beeld.groep, staat, indeling, vloeren, hindernissen, zitplekken, plekken,
    bedienbaar: maakBedienbaar(indeling, staat, IK, beurt, opties.bijMelding),
    /** Voor klanten en personeel: geef dit aan `volgendeWinkelstap` en `volgendePersoneelsstap`. */
    ruimte: { staat, plekken, zelfscan, kaart, vakken: vakken.filter(({ achterBalie }) => !achterBalie) },
    lampen: maakLampplekken(indeling),
    /** Prullenbakken; `plaatsWinkel` meldt ze aan. */
    bakken: indeling.meubels.filter(({ soort }) => soort === 'bak'),
    /** `mensen` zijn anderen in de buurt, voor de poortjes. */
    ververs(sec: number, ik: Plaats, mensen: readonly Plaats[] = []) {
      ingang.zet(ik, mensen);
      bezoek.volg(ik);
      beurt.volg(ik, sec);
      if (sluis && [ik, ...mensen].some((wie) => inUitgang(sluis, wie))) staat.poortje.houdOpen();
      const loopt = staat.tik(sec);
      beweegt = beeld.ververs(sec, ik, mensen) || loopt;
    },
    beweegt: () => beweegt,
    laatLos: beeld.laatLos,
    opruimen() {
      bezoek.sluit();
      beeld.opruimen();
    },
  };
}

export type Winkel = ReturnType<typeof bouwWinkel>;
