import * as THREE from 'three';
import type { Hindernis, Plaats } from './typen';
import { ligtIn } from '../spoor/wereld';
import { begrens, cameraAfstand, EIGEN_OGEN_M, kijkhoek } from './zoom';

const HOOFD_M = 1.62;
const VOETSTAP_M = 0.25;
const MARGE_M = 0.3;
const RUIMTE_BOVEN_GROND_M = 0.35;
/** Zit de camera dichterbij, dan kijk je door je eigen ogen. */
const EIGEN_OGEN_AFSTAND_M = 0.75;

export interface Kijkrichting {
  /** Waar de camera heen kijkt; 0 is noord. */
  hoek: number;
  /** Omlaag is positief. */
  helling: number;
}

/** Waar de camera niet mag komen. */
export interface Omgeving {
  dicht: readonly Hindernis[];
  /** Waar hij overheen kan kijken, maar wat je personage wel verstopt, zoals een plantenbak. */
  laag?: readonly Hindernis[];
  /** Laagste en hoogste punt op deze plek, bijvoorbeeld vloer en plafond. */
  hoogtes: (plek: Plaats) => [laag: number, hoog: number];
  /** Staan de wanden precies op hun plek? Dan mag er niets even voorbijkomen, en gaat de camera meteen naar voren. */
  precies?: () => boolean;
  /** Hoe dicht je bij een buitendeur bent, van 0 tot 1. Daar blijft de camera op afstand; wat ertussen staat valt weg. */
  bijDeur?: (ik: Plaats) => number;
}

/** Zoveel boven een kast blijft de camera, anders zie je de bovenkant van binnen. */
const BOVEN_KAST_M = 0.12;

const inHindernis = (x: number, y: number, z: number, { vlak, van, tot }: Hindernis) =>
  y > van && y < tot + BOVEN_KAST_M && ligtIn([x, z], vlak);

const langs = (van: Plaats, richting: Plaats, ver: number): Plaats =>
  ({ x: van.x + richting.x * ver, y: van.y + richting.y * ver, z: van.z + richting.z * ver });

function isVast({ x, y, z }: Plaats, { dicht, hoogtes }: Omgeving): boolean {
  const [laag, hoog] = hoogtes({ x, y, z });
  return y < laag + RUIMTE_BOVEN_GROND_M || y > hoog - MARGE_M || dicht.some((deel) => inHindernis(x, y, z, deel));
}

/** Loopt van het hoofd naar de camera en stopt voor de eerste muur, trein of het plafond. */
export function vrijeAfstand(hoofd: Plaats, richting: Plaats, gewenst: number, omgeving: Omgeving): number {
  for (let ver = VOETSTAP_M; ver < gewenst + MARGE_M; ver += VOETSTAP_M) {
    if (!isVast(langs(hoofd, richting, ver), omgeving)) continue;
    // De hoek van een kast is soms smaller dan een voetstap; eindig daar niet middenin.
    let vrij = ver - VOETSTAP_M - MARGE_M;
    while (vrij > 0 && isVast(langs(hoofd, richting, vrij), omgeving)) vrij -= MARGE_M / 2;
    return Math.max(0, vrij);
  }
  return gewenst;
}

const UITWIJKEN = [0, 0.3, 0.6, 0.9];
/** Dichterbij dan dit kijk je tegen je eigen achterhoofd aan; dan kan de camera beter omhoog. */
const RUIM_M = 2.6;

/** Zover opzij kijken we of er een paal hangt of een muur staat. */
const OPZIJ_M = 0.7;
/** Is er zoveel lager wel vrij zicht, dan hangt het boven je, zoals een bord of een deurkozijn. */
const ONDERDOOR_M = 0.5;
/** Muren zijn op een halve meter nauwkeurig: een deurpost, of een muur waar je rakelings langs loopt, lijkt hooguit zo dik. */
const VOORBIJ_M = 1.5;

/** Zoveel meter lager past de camera nog onder een deurkozijn door. Liever dat dan een sprong naar je achterhoofd. */
const BUKKEN = [0, 0.25, ONDERDOOR_M, 0.7];
const pastGebukt = ({ x, y, z }: Plaats, lager: number, omgeving: Omgeving) =>
  [0, MARGE_M].every((rand) => !isVast({ x, y: y - lager + rand, z }, omgeving));

/** Eindigt de camera hier in iets, dan mag hij er niet staan, behalve als hij er onderdoor kan bukken, zoals bij een laag plafond. */
const kanStaan = (hoofd: Plaats, richting: Plaats, ver: number, omgeving: Omgeving) =>
  !isVast(langs(hoofd, richting, ver + MARGE_M), omgeving)
  || BUKKEN.some((lager) => lager > 0 && pastGebukt(langs(hoofd, richting, ver), lager, omgeving));

/**
 * Hoe ver de camera achter je mag staan. Een paal, bord of deurkozijn waar je links of rechts langs of onderdoor kunt
 * kijken, mag even voorbijkomen: anders schiet het beeld bij elke deur tegen je achterhoofd.
 */
export function ruimteAchter(hoofd: Plaats, richting: Plaats, gewenst: number, omgeving: Omgeving): number {
  const recht = vrijeAfstand(hoofd, richting, gewenst, omgeving);
  if (recht >= gewenst || omgeving.precies?.()) return recht;
  let ver = voorbijDunne(hoofd, richting, { gewenst, recht }, omgeving);
  while (ver > recht && !onderPlafond(hoofd, langs(hoofd, richting, ver), omgeving)) ver -= VOETSTAP_M;
  return Math.max(recht, ver);
}

/** Past de camera hier, desnoods gebukt? Niet als er een plafond tussen hem en de hoogte van je hoofd zit. */
function onderPlafond(hoofd: Plaats, camera: Plaats, omgeving: Omgeving): boolean {
  if (isVast(camera, omgeving)) return BUKKEN.some((lager) => pastGebukt(camera, lager, omgeving));
  for (let y = camera.y - VOETSTAP_M; y > hoofd.y + VOETSTAP_M; y -= VOETSTAP_M) {
    if (isVast({ ...camera, y }, omgeving)) return false;
  }
  return true;
}

/** Hoe ver de camera komt als hij langs of onder dunne dingen door mag kijken. */
function voorbijDunne(
  hoofd: Plaats, richting: Plaats, { gewenst, recht }: { gewenst: number; recht: number }, omgeving: Omgeving,
): number {
  const laag = { ...hoofd, y: hoofd.y - ONDERDOOR_M };
  // Hangt het boven je, dan bukt de camera eronderdoor; zie `zoekBuk`.
  const onderdoor = vrijeAfstand(laag, richting, gewenst, omgeving);
  if (onderdoor >= gewenst) return onderdoor;
  const plat = Math.hypot(richting.x, richting.z) || 1;
  const kanten = [-OPZIJ_M, OPZIJ_M].map((kant) => Math.max(...[hoofd, laag].map(({ x, y, z }) => {
    const van = { x: x - (richting.z / plat) * kant, y, z: z + (richting.x / plat) * kant };
    return isVast(van, omgeving) ? 0 : vrijeAfstand(van, richting, gewenst, omgeving);
  })));
  const smal = Math.max(Math.min(...kanten), onderdoor);
  const beste = smal > recht && kanStaan(hoofd, richting, smal, omgeving) ? smal : recht;
  const voorbij = recht + VOORBIJ_M;
  // Aan één kant is het vrij: een dunne deurpost komt dan voorbij, een muur niet, ook niet als die schuin achter je staat.
  if (Math.max(...kanten) <= Math.max(beste, Math.min(voorbij, gewenst) - MARGE_M)) return beste;
  return Math.max(beste, ...[hoofd, laag].map((van) => {
    const begin = langs(van, richting, voorbij);
    return voorbij >= gewenst || isVast(begin, omgeving) ? 0 : voorbij + vrijeAfstand(begin, richting, gewenst - voorbij, omgeving);
  }));
}

const richtingVan = ({ hoek }: Kijkrichting, helling: number): Plaats =>
  ({ x: -Math.sin(hoek) * Math.cos(helling), y: Math.sin(helling), z: Math.cos(hoek) * Math.cos(helling) });

/** Je heupen moet je kunnen zien; blad steekt nog wat boven een plantenbak uit. */
const [HEUP_ONDER_HOOFD_M, BLAD_M] = [0.8, 0.2];

/** Staat er vanaf de camera gezien iets laags voor je personage? */
function staatErvoor(hoofd: Plaats, richting: Plaats, ver: number, laag: readonly Hindernis[]): boolean {
  if (laag.length === 0) return false;
  const heup = { ...hoofd, y: hoofd.y - HEUP_ONDER_HOOFD_M };
  const schuin = { ...richting, y: richting.y + HEUP_ONDER_HOOFD_M / Math.max(ver, 1) };
  for (let m = VOETSTAP_M; m < ver; m += VOETSTAP_M) {
    const { x, y, z } = langs(heup, schuin, m);
    if (laag.some(({ vlak, van, tot }) => y > van && y < tot + BLAD_M && ligtIn([x, z], vlak))) return true;
  }
  return false;
}

/** Verder omhoog dan dit alleen als je dan ook echt ruimte krijgt; anders kijk je op je eigen kruin en zie je alleen stoeptegels. */
const HOOG_ZONDER_RUIMTE = 0.3;

/** Hoeveel de camera omhoog moet om genoeg ruimte te hebben, zoals op een trap met een muur of een plantenbak achter je. */
export function zoekUitwijk(hoofd: Plaats, kijk: Kijkrichting, helling: number, gewenst: number, omgeving: Omgeving): number {
  let [beste, meest] = [0, -1];
  for (const extra of UITWIJKEN) {
    const richting = richtingVan(kijk, helling + extra);
    const vrij = ruimteAchter(hoofd, richting, gewenst, omgeving);
    if (omgeving.laag && staatErvoor(hoofd, richting, vrij, omgeving.laag)) continue;
    if (vrij >= Math.min(gewenst, RUIM_M)) return extra;
    if (extra <= HOOG_ZONDER_RUIMTE && vrij > meest + 0.2) [beste, meest] = [extra, vrij];
  }
  return beste;
}

/** In een smalle ruimte, zoals een trein, vult je rug het beeld. Dan kijkt de camera over je schouder: zo ver opzij en omhoog. */
const [SCHOUDER_M, SCHOUDER_OMHOOG] = [0.42, 0.4];
/** Dichterbij dan het eerste is hij helemaal opzij, verder dan het tweede gewoon recht achter je. */
const [KRAP_M, RUIMER_M] = [1.4, 2.2];

/** Je blijft binnen dit deel van het beeld, van het midden naar de rand. Een telefoon is smal: anders loop je half uit beeld. */
const BINNEN_BEELD = 0.55;

/** Hoe ver de camera hier hoogstens opzij mag. */
const grensOpzij = ({ fov, aspect }: THREE.PerspectiveCamera, afstand: number) =>
  BINNEN_BEELD * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * aspect * afstand;

/** De plek van de camera als hij zoveel meter naar rechts schuift. */
const overSchouder = ({ x, y, z }: Plaats, hoek: number, kant: number): Plaats =>
  ({ x: x + Math.cos(hoek) * kant, y: y + Math.abs(kant) * SCHOUDER_OMHOOG, z: z + Math.sin(hoek) * kant });

/** Hoe ver de camera opzij moet; negatief is links, als rechts een muur zit. */
export function zoekSchouder(camera: Plaats, hoek: number, afstand: number, omgeving: Omgeving): number {
  const krap = Math.min(1, Math.max(0, (RUIMER_M - afstand) / (RUIMER_M - KRAP_M)));
  if (krap === 0 || afstand < EIGEN_OGEN_AFSTAND_M) return 0;
  for (const kant of [SCHOUDER_M, -SCHOUDER_M, SCHOUDER_M / 2, -SCHOUDER_M / 2]) {
    if (!isVast(overSchouder(camera, hoek, kant), omgeving)) return kant * krap;
  }
  return 0;
}

/** Zo ver vooruit kijkt hij, in seconden: dan is hij al laag als hij bij de deur is. */
const VOORUIT_S = [0, 0.12, 0.24, 0.36];

/** Hoeveel lager de camera moet, nu of zo meteen, om onder iets door te komen. */
export function zoekBuk(camera: Plaats, vaart: Pick<Plaats, 'x' | 'z'>, omgeving: Omgeving): number {
  let meest = 0;
  for (const s of VOORUIT_S) {
    const [x, z] = [camera.x + vaart.x * s, camera.z + vaart.z * s];
    meest = Math.max(meest, BUKKEN.find((lager) => pastGebukt({ x, y: camera.y, z }, lager, omgeving)) ?? 0);
  }
  return meest;
}

/** Naar voren gaat vlug, anders kijk je door een muur, maar nooit in één sprong: dat voelt als een ander beeld. */
const [NAAR_VOREN, NAAR_ACHTEREN] = [12, 5];
/**
 * En nooit harder dan dit, in meters per seconde. Hij komt rustig op gang: loop je een hoek om, dan is de muur al voorbij voor hij
 * bij je is. Blijft de muur staan, dan gaat hij na `OP_GANG_S` seconden vlug naar voren.
 */
const [EERST_NAAR_VOREN, HARDST_NAAR_VOREN, OP_GANG_S] = [3, 25, 0.5];
/** Zoveel meter in een muur is de muur helemaal weg. */
const MUUR_WEG_M = 0.4;
/** Bij een deur gaat hij heel rustig: anders voelt elke deur als een ander beeld. */
const HARDST_BIJ_DEUR = 1.5;
const glijd = (nu: number, doel: number, sec: number, bijDeur: boolean, klem: number) => {
  const stap = (doel - nu) * (1 - Math.exp(-sec * (doel < nu ? NAAR_VOREN : NAAR_ACHTEREN)));
  if (bijDeur) return nu + begrens(stap, -HARDST_BIJ_DEUR * sec, HARDST_BIJ_DEUR * sec);
  const hardst = EERST_NAAR_VOREN + (HARDST_NAAR_VOREN - EERST_NAAR_VOREN) * Math.min(1, klem / OP_GANG_S) ** 2;
  return Math.max(nu - hardst * sec, nu + stap);
};

/** Camera die soepel achter je aan komt en dichterbij kruipt als er iets in de weg staat. */
export function maakVolgcamera(camera: THREE.PerspectiveCamera) {
  const hoofd = new THREE.Vector3();
  let afstand = 0;
  let uitwijk = 0;
  /** Hoeveel seconden er al iets in de weg staat, en hoe ver de camera daar nog in zit. */
  let [klem, erin] = [0, 0];
  let eerste = true;
  /** Hoe ver de camera nu naast je hoofd zit, in meters naar rechts. */
  let opzij = 0;
  /** Hoeveel hij nu bukt, en hoe hard je gaat. */
  let buk = 0;
  const [vorig, vaart] = [new THREE.Vector3(), new THREE.Vector3()];

  return {
    /** Spring meteen naar de nieuwe plek, bijvoorbeeld na het laden. */
    las: () => void (eerste = true),
    /** Je bent in één keer op een andere hoogte, zoals op het volgende station; het beeld schuift precies mee. */
    schuifHoogte: (dy: number) => void (hoofd.y += dy),
    /** Zit de camera zo dichtbij dat je eigen personage in de weg staat? */
    doorEigenOgen: () => afstand < EIGEN_OGEN_AFSTAND_M,
    /** Van 0 tot 1: hoeveel er weg moet vallen van de muur waar de camera nog even in zit. */
    doorMuur: () => Math.min(1, erin / MUUR_WEG_M),
    ververs(sec: number, ik: Plaats, zoom: number, kijk: Kijkrichting, omgeving: Omgeving, ooghoogte = HOOFD_M) {
      const doel = { x: ik.x, y: ik.y + ooghoogte, z: ik.z };
      // Hoogte volgt trager dan de plek: zo stuitert het beeld niet op een trap.
      const mee = eerste ? 1 : 1 - Math.exp(-sec * 14);
      hoofd.set(doel.x, eerste ? doel.y : hoofd.y + (doel.y - hoofd.y) * mee, doel.z);
      const gewenst = zoom < EIGEN_OGEN_M ? 0 : cameraAfstand(zoom);
      const eigen = kijkhoek(zoom, kijk.helling);
      const bijDeur = omgeving.bijDeur?.(ik) ?? 0;
      // Bij een deur gaat hij ook niet omhoog om ruimte te zoeken: dan kijk je op je kruin, terwijl de gevel toch al wegvalt.
      const omhoog = zoekUitwijk(hoofd, kijk, eigen, gewenst, omgeving) * (1 - bijDeur);
      uitwijk = eerste ? omhoog : uitwijk + (omhoog - uitwijk) * (1 - Math.exp(-sec * 2.5));
      const helling = eigen + uitwijk;
      const richting = richtingVan(kijk, helling);
      const vrij = ruimteAchter(hoofd, richting, gewenst, omgeving);
      const precies = omgeving.precies?.() ?? false;
      afstand = eerste || (precies && vrij < afstand) ? vrij : glijd(afstand, vrij, sec, bijDeur > 0, klem);
      erin = Math.max(0, afstand - vrij);
      klem = erin > 0.05 ? klem + sec : 0;
      camera.position.set(hoofd.x + richting.x * afstand, hoofd.y + richting.y * afstand, hoofd.z + richting.z * afstand);
      camera.rotation.set(-helling, -kijk.hoek, 0, 'YXZ');
      if (!eerste && sec > 0) vaart.lerp(vorig.subVectors(hoofd, vorig).divideScalar(sec), 1 - Math.exp(-sec * 10));
      vorig.copy(hoofd);
      const lager = afstand > KRAP_M && !precies ? zoekBuk(camera.position, vaart, omgeving) : 0;
      buk = eerste ? lager : buk + (lager - buk) * (1 - Math.exp(-sec * (lager > buk ? 14 : 4)));
      camera.position.y -= buk;
      const grens = grensOpzij(camera, afstand);
      const naast = begrens(zoekSchouder(camera.position, kijk.hoek, afstand, omgeving), -grens, grens);
      opzij = eerste ? naast : begrens(opzij + (naast - opzij) * (1 - Math.exp(-sec * 5)), -grens, grens);
      if (precies && isVast(overSchouder(camera.position, kijk.hoek, opzij), omgeving)) opzij = naast;
      camera.position.copy(overSchouder(camera.position, kijk.hoek, opzij));
      eerste = false;
    },
  };
}
