import * as THREE from 'three';
import type { Toneel } from '@/lib/3d/omgeving/toneel';
import type { Punt } from '@/lib/3d/spoor/spoorpad';
import { LIFT_FOV, maakLiftcamera } from '@/lib/3d/wereld/liftcamera';
import { tast } from '@/lib/3d/wereld/camera/tasten';
import type { Vrij } from '@/lib/3d/wereld/plaats/muren';
import type { Ruimte } from '@/lib/3d/wereld/plaats/ruimte';
import type { Hindernis, Plaats, Stand } from '@/lib/3d/wereld/typen';
import { HELLING, maakMeekijker, type Gang } from '@/lib/3d/wereld/meekijken';
import { maakVolgcamera, type Kijkrichting, type Omgeving } from '@/lib/3d/wereld/volgcamera';
import { GANG_FOV, maakGangcamera } from '../halte/gangcamera';
import { maakVastbeeld, type Vaststand } from './vastbeeld';
import type { Stoel } from '../gebruik/zitten';
import { leunOver, OOGHOOGTE_ZITTEND_M, zitblik } from '../bouw/raamblik';
import { BEGIN_M, begrens, EIGEN_OGEN_M, zoomMet } from '@/lib/3d/wereld/zoom';

const HELLINGEN: [number, number] = [-0.45, 1.3];
/** Zo ver moet je lopen voordat het zonlicht opnieuw wordt gericht. */
const LICHT_M = 6;
const FOV = 58;
const WISSEL_S = 0.6;
/** Onder een laag plafond, zoals in een bus, blijft de camera altijd lager. Anders ziet hij alleen het plafond. */
const OOG_LAAG_M = 1.5;

export interface Houdingsoort {
  zit?: boolean;
  /** Is het plafond laag? */
  laag?: boolean;
  /** Stap je nu in of uit een bus? Dan kijk je even door je eigen ogen. */
  deur?: boolean;
}

/** Zittend zijn je ogen lager; kijk je van achter jezelf, dan blijft de camera op hoofdhoogte van wie staat. */
function ooghoogte({ zit = false, laag = false }: Houdingsoort, eigenOgen: boolean): number | undefined {
  if (zit && (eigenOgen || laag)) return OOGHOOGTE_ZITTEND_M;
  return laag ? OOG_LAAG_M : undefined;
}

/** Schuift het beeld in een halve seconde van achter je naar een hoek van de lift, en terug. */
function maakLiftbeeld(camera: THREE.PerspectiveCamera) {
  const lift = maakLiftcamera();
  let deel = 0;
  return {
    binnen: () => deel > 0.5,
    ververs(sec: number, ik: Plaats, kijkhoek: number, vlak: readonly Punt[] | null, anders: number) {
      deel = begrens(deel + (vlak ? sec : -sec) / WISSEL_S, 0, 1);
      if (vlak) lift.ververs(sec, ik, kijkhoek, vlak);
      if (deel === 0) lift.vergeet();
      const zacht = deel * deel * (3 - 2 * deel);
      if (zacht > 0) {
        camera.position.lerp(lift.plek, zacht);
        camera.quaternion.slerp(lift.draai, zacht);
      }
      const fov = anders + (LIFT_FOV - anders) * zacht;
      if (camera.fov === fov) return;
      camera.fov = fov;
      camera.updateProjectionMatrix();
    },
  };
}

/** De richting waarin je tikte, vanaf de camera. */
function maakRichting(camera: THREE.PerspectiveCamera) {
  const straal = new THREE.Raycaster();
  return (x: number, y: number): Plaats => {
    camera.updateMatrixWorld();
    straal.setFromCamera(new THREE.Vector2(x, y), camera);
    return straal.ray.direction;
  };
}

/** Zo laag boven de straat blijft de camera nog net uit de stenen. */
const BOVEN_STRAAT_M = 0.35;

/** Waar de camera niet mag komen, zoals het station of de trein het nu zegt. Buiten blijft hij boven de straat waar je op staat. */
const rondom = (ruimte: () => Ruimte, straat: () => number | null): Vrij => (van, richting, ver) => {
  const { vrij, dicht } = ruimte();
  const [laag, rest] = [straat(), (vrij ?? tast(dicht))(van, richting, ver)];
  if (laag === null || richting.y >= 0) return rest;
  return Math.min(rest, Math.max(0, (laag + BOVEN_STRAAT_M - van.y) / richting.y));
};

/** In het gangpad van een trein is het beeld wijder. */
const gangwijdte = (deel: number) => FOV + (GANG_FOV - FOV) * deel;

type Zitstand = Stand & Pick<Stoel, 'gang' | 'raam' | 'eigenOgen'>;

/** Bij een hoge rug kijk je over de tafel. Alleen bij het gaan zitten richten we de blik. */
function maakTafelblik(kijk: Kijkrichting, las: () => void) {
  let zit = false;
  let helling = HELLING;
  return (stoel: Zitstand | null) => {
    const aanTafel = !!stoel?.eigenOgen;
    if (zit === aanTafel) return zit;
    zit = aanTafel;
    if (stoel && zit) {
      helling = kijk.helling;
      kijk.hoek = stoel.hoek;
      kijk.helling = 0.12;
    } else kijk.helling = helling;
    las();
    return zit;
  };
}

/** Camera achter je personage, met alles wat je met kijken en zoomen doet. */
export function maakKijker(
  { camera, belicht }: Pick<Toneel, 'camera' | 'belicht'>, ruimte: () => Ruimte, inLift: (ik: Plaats) => readonly Punt[] | null,
) {
  camera.fov = FOV;
  camera.near = 0.08;
  camera.far = 12_000;
  camera.updateProjectionMatrix();
  const volg = maakVolgcamera(camera);
  const liftbeeld = maakLiftbeeld(camera);
  const gangbeeld = maakGangcamera(camera);
  const vast = maakVastbeeld(camera);
  const kijk: Kijkrichting = { hoek: 0, helling: HELLING };
  const mee = maakMeekijker(kijk);
  const tafelblik = maakTafelblik(kijk, volg.las);
  let aanTafel = false;
  const licht = new THREE.Vector3(Infinity, 0, 0);
  const richting = maakRichting(camera);
  const [dicht, laag]: [Hindernis[], Hindernis[]] = [[], []];
  let zoom = BEGIN_M;
  let straat: number | null = 0;
  /** Je zit in de trein: je kijkt door je eigen ogen naar buiten. Zo ver zit je hoofd dan van het midden van je stoel. */
  let bijRaam: { x: number; z: number } | null = null;
  const omgeving: Omgeving = { dicht, laag, vrij: rondom(ruimte, () => straat) };
  /** In de trein houdt de gewone camera zijn afstand, los van de wanden: anders schiet hij bij het instappen door je hoofd. */
  const vrijuit: Omgeving = { dicht: [] };
  return {
    ...{ kijk, dicht, laag }, zoom: () => zoom,
    zetZoom: (nieuw: number) => void (zoom = nieuw),
    zoomMet: (factor: number) => (vast.actief() ? zoom : (zoom = zoomMet(zoom, factor))),
    /** Zolang dit geen null is, staat de camera daar stil, wat je ook doet. */
    zetVast: (stand: Vaststand | null) => vast.zet(stand),
    draai(hoek: number, helling: number) {
      mee.draai(hoek);
      kijk.helling = begrens(kijk.helling + helling, ...HELLINGEN);
    },
    /** Hoe ver je naast je personage kijkt, bijvoorbeeld met een fiets aan de hand. */
    opzij: mee.opzij,
    /** Het licht richt zich opnieuw, bijvoorbeeld omdat de wereld is verschoven. */
    richtLicht: () => void licht.setX(Infinity),
    las: () => [volg, gangbeeld].forEach((beeld) => beeld.las()),
    /** De trein neemt je mee: je kijkt binnen precies dezelfde kant op. */
    gaMee(draai: number, dy: number) {
      kijk.hoek += draai;
      volg.schuifHoogte(dy);
    },
    /** Waar je zit, of null. Alleen een stoel in de trein heeft een gangpad. */
    zit(stoel: Zitstand | null) {
      aanTafel = tafelblik(stoel);
      const was = bijRaam;
      bijRaam = stoel?.gang ? leunOver(stoel, stoel.gang, stoel.raam) : null;
      if (was && !bijRaam) gangbeeld.vanStoel();
      if (Boolean(was) !== Boolean(bijRaam)) Object.assign(kijk, stoel?.gang ? zitblik(stoel, stoel.gang) : { helling: HELLING });
    },
    langsSmal: () => (gangbeeld.actief() ? 0 : volg.langsSmal()),
    doorEigenOgen: () => gangbeeld.doorOgen() || volg.doorEigenOgen() && !gangbeeld.actief() && !liftbeeld.binnen() && !vast.actief(),
    /** `gang` is hoe je loopt, zodat de camera achter je blijft; null als je vliegt of zit. */
    ververs(sec: number, ik: Plaats, gang: Gang | null, soort: Houdingsoort = {}) {
      straat = ik.y > -0.5 ? Math.min(0, ik.y) : null;
      mee.ververs(sec, gang);
      // In het gangpad doet de andere camera het werk. Stap je uit, dan begint deze meteen op zijn gewone afstand.
      if (gangbeeld.deel() === 1) volg.las();
      const inTrein = !bijRaam && gang && zoom >= EIGEN_OGEN_M ? ruimte().rijtuig?.() ?? null : null;
      if (bijRaam) volg.ververs(sec, { x: ik.x + bijRaam.x, y: ik.y, z: ik.z + bijRaam.z }, 0, kijk, omgeving, OOGHOOGTE_ZITTEND_M);
      else if (aanTafel) volg.ververs(sec, ik, 0, kijk, omgeving, OOGHOOGTE_ZITTEND_M);
      else volg.ververs(sec, ik, soort.deur ? 0 : zoom, kijk, inTrein ? vrijuit : omgeving, ooghoogte(soort, zoom < EIGEN_OGEN_M));
      // Zit je bij het raam, dan sta je niet in de deur: de wand blijft heel.
      gangbeeld.ververs(sec, inTrein, ik, kijk, zoom, !bijRaam && ruimte().doorTrein?.());
      // Wie zelf door zijn eigen ogen wil kijken, mag dat ook in de lift.
      liftbeeld.ververs(sec, ik, kijk.hoek, zoom < EIGEN_OGEN_M ? null : inLift(ik), vast.wijdte(gangwijdte(gangbeeld.deel())));
      vast.ververs(sec);
      if (Math.hypot(licht.x - ik.x, licht.z - ik.z) > LICHT_M + Math.max(0, ik.y)) belicht(licht.set(ik.x, 0, ik.z));
    },
    richting,
  };
}

export type Kijker = ReturnType<typeof maakKijker>;
