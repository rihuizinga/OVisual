import * as THREE from 'three';
import type { Bon } from '@/lib/winkel/kassa';
import { Winkelstaat, type Klank } from '@/lib/winkel/winkelstaat';
import type { Plaats } from '../wereld/typen';
import { maakBedienbaar } from './bediening/bedienbaar';
import { maakBereidbeeld } from './beweging/bereidbeeld';
import { maakDeurbeeld } from './beweging/deuren';
import { maakPoortjes } from './beweging/poortjes';
import { maakSchermen } from './beweging/schermen';
import { maakIndeling, type Winkelmaat } from './indeling';
import type { Winkelsoort } from './indeling/typen';
import { leenProductvel } from './product/productvel';
import { maakLosProduct, maakSchappen } from './product/schappen';
import { bouwVast } from './vorm/bouwVast';
import { maakWinkellicht, volgOog } from './vorm/verf';

/** Zo heet de speler in de boekhouding van de winkel. */
export const IK = 'ik';
const VER_M = 15;
/** Buiten deze strook voor de deur ben je de winkel uit. */
const [DREMPEL_BINNEN, DREMPEL_BUITEN] = [-0.3, 0.55];

const TINTEN: Record<Winkelsoort, string> = {
  supermarkt: '#0b7fc1', kiosk: '#c8322b', koffie: '#1f6f5c', snacks: '#d9480f', bakker: '#b5762c', winkel: '#5a4a8a',
};

export interface Winkelopties extends Winkelmaat {
  /** De echte naam, zoals die ook op de pui staat. */
  naam: string;
  toeval: () => number;
  tint?: string;
  /** Betaald en nu van diegene. Zonder bon gaat het om iets dat al betaald was en nu klaarstond. */
  bijGekocht?: (wie: string, producten: readonly string[], bon: Bon | null) => void;
  bijKlank?: (klank: Klank, bron: string) => void;
  /** Eén zin voor de speler, in gewone taal. */
  bijMelding?: (tekst: string) => void;
}

/** Afstand tot de winkelruimte; binnen is dat nul. */
const verVan = ({ breed, diep }: Winkelmaat, { x, y, z }: Plaats) =>
  Math.hypot(Math.max(0, Math.abs(x) - breed / 2), y, Math.max(0, z, -diep - z));

/** Houdt bij of de speler binnen is; bij het weggaan ruimt het op wat niet betaald is. */
function maakBezoek({ breed, diep }: Winkelmaat, staat: Winkelstaat, { bijGekocht, bijMelding }: Winkelopties) {
  let binnen = false;
  return ({ x, y, z }: Plaats) => {
    const ernaast = Math.abs(x) > breed / 2 + 0.4 || z < -diep - 0.4 || Math.abs(y) > 2;
    const nu = !ernaast && z < (binnen ? DREMPEL_BUITEN : DREMPEL_BINNEN);
    if (binnen && !nu) {
      // Wat al betaald is gaat mee, ook als je er niet op hebt gewacht.
      const besteld = staat.neemBetaaldMee(IK);
      if (besteld.length > 0) bijGekocht?.(IK, besteld, null);
      if (staat.vertrek(IK) > 0) bijMelding?.('Wat je niet had betaald, ligt weer op het schap.');
    }
    binnen = nu;
  };
}

/** De plattegrond en de boekhouding: alles wat een winkel weet, zonder beeld. */
function maakZaak(opties: Winkelopties) {
  const { bijGekocht, bijKlank } = opties;
  const wacht = { bijIngang: false };
  // De ingang is alleen dicht voor jou, en alleen als je er met onbetaalde spullen doorheen terug wilt.
  const ingang = (): boolean => !(wacht.bijIngang && staat.dingen(IK).length > 0);
  const indeling = maakIndeling(opties, opties.toeval, { ingang, uitgang: () => staat.poortOpen() });
  const staat: Winkelstaat = new Winkelstaat({
    vakken: indeling.vakken.map(({ id, product, ruimte, deur, luik }) => ({ id, product, ruimte, deur, ...(luik && { luik }) })),
    deuren: indeling.deuren.map(({ id }) => id),
    kassas: indeling.plekken.kassa.map((_, i) => `kassa-${i}`),
    poort: indeling.sluis !== null,
    rijplekken: indeling.plekken.rij.length,
    bijGekocht: (wie, bon, mee) => bijGekocht?.(wie, mee, bon),
    bijOpgehaald: (wie, product) => bijGekocht?.(wie, [product], null),
    ...(bijKlank && { bijKlank }),
  });
  return { indeling, staat, ingang, wacht };
}

type Zaak = ReturnType<typeof maakZaak>;

/** Alles wat je ziet. */
function tekenZaak({ indeling, staat, ingang }: Zaak, naam: string, tint: string) {
  const { soort, sluis } = indeling;
  const producten = leenProductvel();
  const licht = maakWinkellicht(indeling);
  const groep = new THREE.Group();
  const vast = bouwVast({ indeling, naam, tint, producten, licht });
  volgOog(licht, vast.vloer, groep);
  vast.vloer.renderOrder = -1;
  const schappen = maakSchappen(indeling.vakken, staat.voorraad, producten, licht);
  const deuren = maakDeurbeeld(soort === 'snacks' ? 'luik' : 'koel', indeling.deuren, staat.deuren, vast.vel, licht);
  const poortjes = sluis && maakPoortjes(sluis, () => staat.poortOpen(), vast.vel, licht);
  const schermen = maakSchermen({ indeling, staat, tint, naam, wie: IK });
  const bereid = maakBereidbeeld(indeling, staat.bereiding, (id) => maakLosProduct(id, producten, licht));
  const dichtbij = new THREE.Group().add(deuren.groep);
  if (bereid) dichtbij.add(bereid.groep);
  if (poortjes) dichtbij.add(poortjes.groep);
  if (schermen) dichtbij.add(schermen.mesh);
  groep.add(vast.groep, schappen.groep, dichtbij);

  return {
    groep,
    /** Geeft terug of er iets bewoog. */
    ververs(sec: number, ik: Plaats, mensen: readonly Plaats[], ver: boolean): boolean {
      dichtbij.visible = !ver;
      const anders = schappen.ververs(ver ? null : ik);
      if (ver) return anders;
      deuren.ververs();
      schermen?.ververs();
      const [poort, maakt] = [poortjes?.ververs(sec, ingang() ? [ik, ...mensen] : mensen), bereid?.ververs(sec)];
      return Boolean(poort || maakt) || anders;
    },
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
export function bouwWinkel(opties: Winkelopties) {
  const zaak = maakZaak(opties);
  const { indeling, staat, wacht } = zaak;
  const { sluis, plekken, vloeren, hindernissen, zitplekken, zelfscan, kaart, vakken } = indeling;
  const beeld = tekenZaak(zaak, opties.naam, opties.tint ?? TINTEN[opties.soort]);
  const bezoek = maakBezoek(indeling, staat, opties);
  let beweegt = true;
  return {
    groep: beeld.groep, staat, indeling, vloeren, hindernissen, zitplekken, plekken,
    bedienbaar: maakBedienbaar(indeling, staat, IK),
    /** Voor klanten en personeel: geef dit aan `volgendeWinkelstap` en `volgendePersoneelsstap`. */
    ruimte: { staat, plekken, zelfscan, kaart, vakken: vakken.filter(({ achterBalie }) => !achterBalie) },
    /** Prullenbakken; `plaatsWinkel` meldt ze aan. */
    bakken: indeling.meubels.filter(({ soort }) => soort === 'bak'),
    /** `mensen` zijn anderen in de buurt, voor de poortjes. */
    ververs(sec: number, ik: Plaats, mensen: readonly Plaats[] = []) {
      wacht.bijIngang = sluis !== null && Math.hypot(ik.x - sluis.ingang[0], ik.z - sluis.z) < 1.1;
      bezoek(ik);
      const loopt = staat.tik(sec);
      beweegt = beeld.ververs(sec, ik, mensen, verVan(indeling, ik) > VER_M) || loopt;
    },
    beweegt: () => beweegt,
    opruimen: beeld.opruimen,
  };
}

export type Winkel = ReturnType<typeof bouwWinkel>;
