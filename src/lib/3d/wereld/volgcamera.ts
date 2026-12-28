import * as THREE from 'three';
import { klem, kortsteDraai } from '@/lib/rekenen/getal';
import { zoekUitwijk } from './camera/helling';
import { lijnAchter, maakZicht, richtingVan, ruimteAchter, type Kijkrichting, type Omgeving } from './camera/ruimte';
import type { Vrij } from './plaats/muren';
import type { Plaats } from './typen';
import { cameraAfstand, EIGEN_OGEN_M, kijkhoek } from './zoom';

export type { Kijkrichting, Omgeving } from './camera/ruimte';

const HOOFD_M = 1.62;
/** Zit de camera dichterbij, dan kijk je door je eigen ogen; pas iets verder zie je jezelf weer. Zo knippert je rug niet. */
const [EIGEN_OGEN_AFSTAND_M, WEER_JEZELF_M] = [0.75, 0.95];

/** In een krappe ruimte vult je rug het beeld. Dan kijkt de camera over je schouder. */
const SCHOUDER_M = 0.42;
/** Dichterbij dan het eerste is hij helemaal opzij, verder dan het tweede gewoon recht achter je. */
const [KRAP_M, RUIMER_M] = [1.4, 2.2];
/** Je blijft binnen dit deel van het beeld, van het midden naar de rand. Een telefoon is smal: anders loop je half uit beeld. */
const BINNEN_BEELD = 0.55;

/**
 * Zo ver vooruit kijkt de camera, in seconden: waar sta je dan, en welke kant kijk je op? Komt daar een muur, dan schuift hij nu al
 * naar je toe. Zo is hij er op tijd, zonder door de muur te kijken en zonder te schieten.
 */
const VOORUIT_S = Array.from({ length: 20 }, (_, i) => (i + 1) * 0.04);
/** Zo snel schuift hij dan, in meters per seconde; en zo hard hooguit als de bocht onverwacht kwam. */
const [RUSTIG_MS, HARDST_MS] = [5, 13];
/**
 * Loop je vlak langs een muur, dan hangt hij alvast iets dichterbij: begin je te draaien, dan is die muur er meteen. Zoveel meter mag
 * het per radiaal schelen, en dichterbij dan `LANGS_MUUR_M` komt hij hier niet voor.
 */
const [OPZIJ_RAD, PER_RADIAAL, LANGS_MUUR_M] = [[0.08, 0.16, 0.24, 0.32], 5, 3];
/** Weer naar achteren gaat trager, en pas als het even vrij blijft: langs een rij palen pompt het beeld anders heen en weer. */
const [TERUG, TERUG_MS, WACHT_S] = [3, 3.5, 0.2];
/** Harder draai of ren je niet; een sprong naar een andere plek telt niet als vaart. */
const [HARDST_DRAAIEN, HARDST_LOPEN] = [4, 12];

/**
 * Een kolom of deurpost is smal: is het aan weerskanten ervan vrij, dan blijft de camera hangen en valt die even weg. Anders schiet het
 * beeld bij elke kolom naar je achterhoofd en terug. Een muur is nooit aan twee kanten vrij.
 */
const SMAL_RAD = [0.1, 0.17, 0.24, 0.33, 0.42];
/** Zo snel valt zo'n kolom weg en komt hij terug. */
const WEGVAL = 14;

/** Hoe ver de camera hier hoogstens opzij mag. */
const grensOpzij = ({ fov, aspect }: THREE.PerspectiveCamera, afstand: number) =>
  BINNEN_BEELD * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * aspect * afstand;

const plekVan = ({ x, y, z }: Plaats, richting: Plaats, ver: number): Plaats =>
  ({ x: x + richting.x * ver, y: y + richting.y * ver, z: z + richting.z * ver });

const opzijVan = ({ x, y, z }: Plaats, hoek: number, kant: number): Plaats =>
  ({ x: x + Math.cos(hoek) * kant, y, z: z + Math.sin(hoek) * kant });

/** Hoe ver er naast je hoofd ruimte is; negatief is links. */
function naast(zicht: Vrij, hoofd: Plaats, hoek: number, meter: number): number {
  const kant = Math.sign(meter);
  return kant * lijnAchter(zicht, hoofd, { x: Math.cos(hoek) * kant, y: 0, z: Math.sin(hoek) * kant }, Math.abs(meter));
}

/** Hoe ver de camera opzij moet; negatief is links, als rechts een muur zit. */
export function zoekSchouder(zicht: Vrij, hoofd: Plaats, hoek: number, afstand: number): number {
  const krap = klem((RUIMER_M - afstand) / (RUIMER_M - KRAP_M));
  if (krap === 0 || afstand < EIGEN_OGEN_AFSTAND_M) return 0;
  const [rechts, links] = [naast(zicht, hoofd, hoek, SCHOUDER_M), naast(zicht, hoofd, hoek, -SCHOUDER_M)];
  return (rechts >= -links - 0.05 ? rechts : links) * krap;
}

/** Hij kan `recht` ver, maar als er alleen iets smals tussen staat, blijft hij gewoon op afstand. */
function langsSmal(zicht: Vrij, van: Plaats, { hoek, helling }: Kijkrichting, recht: number, gewenst: number): number {
  if (recht >= gewenst) return recht;
  const kant = (teken: number) => SMAL_RAD
    .map((schuin) => richtingVan(hoek + schuin * teken, helling))
    .find((richting) => lijnAchter(zicht, van, richting, gewenst) >= gewenst);
  const [rechts, links] = [kant(1), kant(-1)];
  if (!rechts || !links) return recht;
  // Hij mag er wel achter hangen, maar niet erin: van opzij moet hij daar kunnen komen.
  const eind = plekVan(van, richtingVan(hoek, helling), gewenst);
  return [rechts, links].every((richting) => komtBij(zicht, plekVan(van, richting, gewenst), eind)) ? gewenst : recht;
}

function komtBij(zicht: Vrij, van: Plaats, naar: Plaats): boolean {
  const [x, y, z] = [naar.x - van.x, naar.y - van.y, naar.z - van.z];
  const ver = Math.hypot(x, y, z);
  return zicht(van, { x: x / ver, y: y / ver, z: z / ver }, ver) >= ver;
}

/** Meet hoe hard je loopt en draait, en zegt waar je straks bent. */
function maakVooruitblik() {
  const [vorig, vaart] = [new THREE.Vector3(), new THREE.Vector3()];
  let [hoek, draai] = [0, 0];
  return {
    begin(hoofd: THREE.Vector3, kijk: number) {
      vorig.copy(hoofd);
      vaart.set(0, 0, 0);
      [hoek, draai] = [kijk, 0];
    },
    meet(sec: number, hoofd: THREE.Vector3, kijk: number) {
      if (sec <= 0) return;
      const mee = 1 - Math.exp(-sec * 18);
      vaart.lerp(vorig.subVectors(hoofd, vorig).divideScalar(sec).clampLength(0, HARDST_LOPEN), mee);
      draai += (klem(kortsteDraai(kijk - hoek) / sec, -HARDST_DRAAIEN, HARDST_DRAAIEN) - draai) * mee;
      vorig.copy(hoofd);
      hoek = kijk;
    },
    straks: (sec: number) => ({
      hoofd: { x: vorig.x + vaart.x * sec, y: vorig.y + vaart.y * sec, z: vorig.z + vaart.z * sec }, hoek: hoek + draai * sec,
    }),
    staatStil: () => vaart.length() < 0.05 && Math.abs(draai) < 0.02,
  };
}

type Vooruitblik = ReturnType<typeof maakVooruitblik>;

/** Hoe ver hij nu mag, met alles wat er zo meteen aankomt. */
function opTijd(zicht: Vrij, blik: Vooruitblik, helling: number, nu: number): number {
  let doel = nu;
  const { hoofd: hier, hoek } = blik.straks(0);
  for (const schuin of nu > LANGS_MUUR_M ? OPZIJ_RAD : []) {
    for (const kant of [schuin, -schuin]) {
      const recht = lijnAchter(zicht, hier, richtingVan(hoek + kant, helling), nu);
      const ver = langsSmal(zicht, hier, { hoek: hoek + kant, helling }, recht, nu);
      doel = Math.min(doel, Math.max(LANGS_MUUR_M, ver + schuin * PER_RADIAAL));
    }
  }
  if (blik.staatStil()) return doel;
  for (const sec of VOORUIT_S) {
    const vast = sec * RUSTIG_MS;
    if (vast >= doel) break;
    const straks = blik.straks(sec);
    // Loop je zelf ergens tegenaan, dan kom je daar niet: kijk niet verder dan de muur voor je.
    const weg = { x: straks.hoofd.x - hier.x, y: 0, z: straks.hoofd.z - hier.z };
    const ver = Math.hypot(weg.x, weg.z);
    if (ver > 0.05 && zicht(hier, { x: weg.x / ver, y: 0, z: weg.z / ver }, ver) < ver) break;
    const recht = lijnAchter(zicht, straks.hoofd, richtingVan(straks.hoek, helling), nu);
    doel = Math.min(doel, vast + langsSmal(zicht, straks.hoofd, { hoek: straks.hoek, helling }, recht, nu));
  }
  return doel;
}

/** Camera die soepel achter je aan komt, op tijd dichterbij kruipt als er iets in de weg komt, en nooit in of achter een muur staat. */
export function maakVolgcamera(camera: THREE.PerspectiveCamera) {
  const hoofd = new THREE.Vector3();
  const blik = maakVooruitblik();
  let [afstand, uitwijk, opzij, vrijSinds] = [0, 0, 0, 0];
  let eerste = true;
  let doorOgen = false;
  /** Van 0 tot 1: staat er iets smals tussen de camera en jou? */
  let smal = 0;

  function schuif(sec: number, doel: number) {
    vrijSinds = doel > afstand + 0.02 ? vrijSinds + sec : 0;
    if (doel <= afstand) afstand = Math.max(doel, afstand - HARDST_MS * sec);
    else if (vrijSinds > WACHT_S) afstand += Math.min((doel - afstand) * (1 - Math.exp(-sec * TERUG)), TERUG_MS * sec);
  }

  return {
    /** Spring meteen naar de nieuwe plek, bijvoorbeeld na het laden. */
    las: () => void (eerste = true),
    /** Je bent in één keer op een andere hoogte, zoals op het volgende station; het beeld schuift precies mee. */
    schuifHoogte: (dy: number) => void (hoofd.y += dy),
    /** Zit de camera zo dichtbij dat je eigen personage in de weg staat? */
    doorEigenOgen: () => doorOgen,
    /** Van 0 tot 1: hoeveel er weg moet vallen van een kolom of deurpost tussen de camera en jou. */
    langsSmal: () => (smal < 0.02 ? 0 : smal),
    ververs(sec: number, ik: Plaats, zoom: number, kijk: Kijkrichting, omgeving: Omgeving, ooghoogte = HOOFD_M) {
      const hoog = ik.y + ooghoogte;
      // Hoogte volgt trager dan de plek: zo stuitert het beeld niet op een trap.
      hoofd.set(ik.x, eerste ? hoog : hoofd.y + (hoog - hoofd.y) * (1 - Math.exp(-sec * 14)), ik.z);
      if (eerste) blik.begin(hoofd, kijk.hoek);
      else blik.meet(sec, hoofd, kijk.hoek);
      const zicht = maakZicht(omgeving);
      const gewenst = zoom < EIGEN_OGEN_M ? 0 : cameraAfstand(zoom);
      const eigen = kijkhoek(zoom, kijk.helling);

      const anders = gewenst > 0 ? zoekUitwijk(zicht, hoofd, { hoek: kijk.hoek, helling: eigen }, gewenst, omgeving.laag) : 0;
      uitwijk = eerste ? anders : uitwijk + (anders - uitwijk) * (1 - Math.exp(-sec * 3.5));
      const helling = eigen + uitwijk;
      const richting = richtingVan(kijk.hoek, helling);

      const grens = grensOpzij(camera, afstand);
      const schouder = klem(zoekSchouder(zicht, hoofd, kijk.hoek, afstand), -grens, grens);
      opzij = eerste ? 0 : opzij + (schouder - opzij) * (1 - Math.exp(-sec * 5));
      // Ook onderweg naar de andere schouder blijft hij uit de wand.
      if (opzij !== 0) opzij = naast(zicht, hoofd, kijk.hoek, opzij);
      const van = opzijVan(hoofd, kijk.hoek, opzij);

      const recht = ruimteAchter(zicht, van, richting, gewenst);
      const nu = langsSmal(zicht, van, { hoek: kijk.hoek, helling }, recht, gewenst);
      if (eerste) afstand = nu;
      else schuif(sec, opTijd(zicht, blik, helling, nu));
      // Wat er ook gebeurt: nooit in of achter een muur.
      afstand = Math.min(afstand, nu);
      const ervoor = afstand > recht + 0.05 ? 1 : 0;
      smal = eerste ? ervoor : smal + (ervoor - smal) * (1 - Math.exp(-sec * WEGVAL));
      doorOgen = afstand < (doorOgen ? WEER_JEZELF_M : EIGEN_OGEN_AFSTAND_M);
      camera.position.set(van.x + richting.x * afstand, van.y + richting.y * afstand, van.z + richting.z * afstand);
      camera.rotation.set(-helling, -kijk.hoek, 0, 'YXZ');
      eerste = false;
    },
  };
}
