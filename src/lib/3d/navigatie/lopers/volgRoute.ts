import type { Navigatie, Plaats } from '../../wereld/typen';
import type { Drukte, Omstander } from './drukte';
import { isTrap, MAX_STAP_M } from '../staan';

/** Iemand die een route loopt. `volgRoute` werkt plek, hoek en snelheid bij. */
export interface Loper extends Omstander {
  route: readonly Plaats[];
  /** Punt van de route waar iemand nu naartoe loopt. */
  volgende: number;
  /** Loopsnelheid waar iemand naar streeft, in meters per seconde. */
  tempo: number;
  /** Kijkrichting: 0 is noord, rechtsom. */
  hoek: number;
  /** Seconden zonder vooruitgang. */
  stil: number;
  /** Achter een hoek blijven haken: eerst terug naar het vorige punt van de route. */
  terug: boolean;
  /** Hoe vaak iemand op weg naar dit doel al een nieuwe route nodig had. */
  omwegen: number;
}

/** `vast`: ook een nieuwe route hielp niet; kies een ander doel. */
export type Voortgang = 'onderweg' | 'klaar' | 'vast';

type Richting = readonly [x: number, z: number];

const STRAAL_M = 0.3;
const KIJK_M = 2.4;
const VOORUIT_SEC = 1.6;
/** Zo precies kom je bij een punt, of je bent er vlak langs gelopen. */
const BIJ_PUNT_M = 0.12;
const LANGS_PUNT_M = 0.7;
const HAPER_SEC = 0.8;
/** Zo smal maak je je als je achter een hoekje blijft haken; je blijft dan nog ruim van het spoor. */
const SMAL_M = 0.15;
const SMAL_SEC = 0.25;
/** Over een kiertje tussen twee vloeren stap je in één keer heen. */
const KIER_M = 0.2;
const KIJK_TRAP_M = 0.2;
/** Staat er al iemand op je eindpunt, dan is ernaast ook goed. */
const NAAST_EIND_M = 1.3;
const MAX_OMWEGEN = 2;
const LIFT_MPS = 1.2;
const VAST_SEC = 4;
const TRAAGHEID = 6;
const DRAAI_PER_SEC = 5;

export const beginRoute = (plek: Plaats, route: readonly Plaats[], tempo = 1.35, hoek = 0): Loper =>
  ({ plek, route, volgende: 1, tempo, hoek, vx: 0, vz: 0, stil: 0, terug: false, omwegen: 0 });

/** Opzij voor wie je tegemoetkomt (bij twijfel naar rechts), en uit elkaar als je tegen iemand aan staat. */
function ontwijk(loper: Loper, wx: number, wz: number, drukte: Drukte): [vx: number, vz: number] {
  const { plek, tempo, straal = STRAAL_M } = loper;
  let [opzij, duwX, duwZ, rem] = [0, 0, 0, 1];
  drukte.rond(plek, KIJK_M, (ander) => {
    if (ander === loper) return;
    const [rx, rz] = [ander.plek.x - plek.x, ander.plek.z - plek.z];
    const ver = Math.hypot(rx, rz) || 0.01;
    const samen = straal + (ander.straal ?? STRAAL_M);
    if (ver < samen + 0.1) {
      const kracht = (samen + 0.1 - ver) * 4;
      duwX -= (rx / ver) * kracht;
      duwZ -= (rz / ver) * kracht;
    }
    const [vx, vz] = [wx * tempo - ander.vx, wz * tempo - ander.vz];
    const snel2 = vx * vx + vz * vz;
    const over = snel2 > 0.01 ? (rx * vx + rz * vz) / snel2 : -1;
    if (over < 0 || over > VOORUIT_SEC) return;
    // Hoe ver we elkaar passeren als niemand uitwijkt; positief is rechts van mij.
    const naast = wx * (rz - vz * over) - wz * (rx - vx * over);
    if (Math.abs(naast) > samen + 0.15) return;
    const dringend = 1 - over / VOORUIT_SEC;
    opzij += (naast > 0.05 ? -1 : 1) * dringend * 1.1;
    const zelfdeKant = ander.vx * wx + ander.vz * wz;
    if (zelfdeKant > 0.2 && ver < samen + 0.6) rem = Math.min(rem, Math.max(0.35, zelfdeKant / tempo));
  });
  const zij = Math.max(-1, Math.min(1, opzij)) * tempo;
  // Rechts van de looprichting (wx, wz) is (-wz, wx): x is oost en z is zuid.
  return [wx * tempo * rem - wz * zij + duwX, wz * tempo * rem + wx * zij + duwZ];
}

function draaiNaar(hoek: number, doel: number, hoogstens: number): number {
  const verschil = Math.atan2(Math.sin(doel - hoek), Math.cos(doel - hoek));
  return hoek + Math.max(-hoogstens, Math.min(hoogstens, verschil));
}

/** Recht omhoog of omlaag van het vorige punt naar dit punt. */
function isLiftstuk(route: readonly Plaats[], welke: number): boolean {
  const [van, naar] = [route[welke - 1], route[welke]];
  return van !== undefined && naar !== undefined && Math.hypot(naar.x - van.x, naar.z - van.z) < 0.8 && Math.abs(naar.y - van.y) > 1.5;
}

/** In een lift gaat alleen de hoogte omhoog of omlaag. */
function inLift(loper: Loper, doel: Plaats, sec: number): boolean {
  const { x, y, z } = loper.plek;
  if (loper.terug || !isLiftstuk(loper.route, loper.volgende)) return false;
  const omhoog = Math.max(-LIFT_MPS * sec, Math.min(LIFT_MPS * sec, doel.y - y));
  loper.plek = Math.abs(doel.y - y) < 0.01 ? { x: doel.x, y: doel.y, z: doel.z } : { x, y: y + omhoog, z };
  [loper.vx, loper.vz, loper.stil] = [0, 0, 0];
  if (loper.plek.y === doel.y) loper.volgende++;
  return true;
}

function isBereikt({ plek, route }: Loper, welke: number): boolean {
  const [punt, vorige] = [route[welke]!, route[welke - 1]];
  const [dx, dz] = [punt.x - plek.x, punt.z - plek.z];
  const ver = Math.hypot(dx, dz);
  // Een lift moet echt stilstaan op de verdieping, en je staat er helemaal in voor hij vertrekt.
  if (Math.abs(punt.y - plek.y) > (isLiftstuk(route, welke) ? 0.01 : MAX_STAP_M)) return false;
  if (ver < BIJ_PUNT_M) return true;
  if (isLiftstuk(route, welke + 1)) return false;
  // Wie door anderen opzij is geduwd, hoeft niet terug naar het precieze punt.
  return ver < LANGS_PUNT_M && welke < route.length - 1 && vorige !== undefined && dx * (punt.x - vorige.x) + dz * (punt.z - vorige.z) < 0;
}

const opTrap = (navigatie: Navigatie, plek: Plaats): boolean => {
  const vloer = navigatie.vloerBij(plek);
  return vloer !== null && isTrap({ vloer });
};

/** Wie langs een trap moet, gaat er niet op, ook niet als het druk is: dan loop je er schuin langs. */
function langsTrap(navigatie: Navigatie, loper: Loper, doel: Plaats, [dx, dz]: Richting): Richting {
  const { plek } = loper;
  const straks = (x: number, z: number) => {
    const ver = KIJK_TRAP_M / Math.max(0.001, Math.hypot(x, z));
    return navigatie.stap(plek, x * ver, z * ver, SMAL_M);
  };
  if (Math.abs(doel.y - plek.y) > MAX_STAP_M || !opTrap(navigatie, straks(dx, dz))) return [dx, dz];
  if (opTrap(navigatie, plek) || opTrap(navigatie, doel)) return [dx, dz];
  for (const hoek of [0.5, -0.5, 1, -1, 1.5, -1.5, 2.2, -2.2]) {
    const [x, z] = [dx * Math.cos(hoek) - dz * Math.sin(hoek), dx * Math.sin(hoek) + dz * Math.cos(hoek)];
    if (!opTrap(navigatie, straks(x, z))) return [x, z];
  }
  return [0, 0];
}

/** Gewoon lopen; wie even stilvalt, maakt zich smal of stapt over een kiertje. */
function zetStap(navigatie: Navigatie, { plek, stil, straal = STRAAL_M }: Loper, [dx, dz]: Richting, [wx, wz]: Richting): Plaats {
  const gewoon = navigatie.stap(plek, dx, dz, straal);
  if (stil < SMAL_SEC || (gewoon.x - plek.x) * wx + (gewoon.z - plek.z) * wz > 0.3 * Math.hypot(dx, dz)) return gewoon;
  const smal = navigatie.stap(plek, dx, dz, SMAL_M);
  if (smal.x !== plek.x || smal.z !== plek.z) return smal;
  return navigatie.stap(plek, wx * KIER_M, wz * KIER_M, SMAL_M);
}

/** Wat je doet als het niet opschiet: terug naar het vorige punt, ernaast gaan staan, of een andere weg zoeken. */
function raakLos(navigatie: Navigatie, loper: Loper, ver: number): Voortgang {
  const { route, volgende, stil, plek } = loper;
  if (stil > HAPER_SEC && volgende === route.length - 1 && !loper.terug && ver < NAAST_EIND_M) {
    [loper.volgende, loper.vx, loper.vz] = [route.length, 0, 0];
    return 'klaar';
  }
  if (stil > HAPER_SEC && volgende > 1) loper.terug = true;
  if (stil < VAST_SEC) return 'onderweg';
  const anders = loper.omwegen < MAX_OMWEGEN ? navigatie.route(plek, route.at(-1)!) : null;
  if (!anders) return 'vast';
  Object.assign(loper, { route: anders, volgende: 1, stil: 0, terug: false, omwegen: loper.omwegen + 1 });
  return 'onderweg';
}

/** Zet iemand een stukje verder op zijn route, rustig om anderen heen. Loopt nooit van de vloer af. */
export function volgRoute(navigatie: Navigatie, loper: Loper, sec: number, drukte?: Drukte): Voortgang {
  const { route, plek } = loper;
  while (loper.volgende < route.length && isBereikt(loper, loper.volgende)) loper.volgende++;
  if (loper.terug && isBereikt(loper, loper.volgende - 1)) loper.terug = false;
  const doel = route[loper.terug ? loper.volgende - 1 : loper.volgende];
  if (!doel) {
    [loper.vx, loper.vz] = [0, 0];
    return 'klaar';
  }
  if (inLift(loper, doel, sec)) return 'onderweg';
  const [dx, dz] = [doel.x - plek.x, doel.z - plek.z];
  const ver = Math.hypot(dx, dz) || 1;
  const [wx, wz] = [dx / ver, dz / ver];
  const [gx, gz] = drukte ? ontwijk(loper, wx, wz, drukte) : [wx * loper.tempo, wz * loper.tempo];
  const mee = Math.min(1, sec * TRAAGHEID);
  let [vx, vz] = [loper.vx + (gx - loper.vx) * mee, loper.vz + (gz - loper.vz) * mee];
  const teSnel = Math.hypot(vx, vz) / (loper.tempo * 1.25);
  if (teSnel > 1) [vx, vz] = [vx / teSnel, vz / teSnel];
  // Niet voorbij het laatste punt schieten.
  const rek = loper.volgende === route.length - 1 ? Math.min(1, ver / Math.max(0.01, Math.hypot(vx, vz) * sec)) : 1;
  const stroom = navigatie.vloerBij(plek)?.stroom ?? [0, 0];
  const stap = langsTrap(navigatie, loper, doel, [(vx * rek + stroom[0]) * sec, (vz * rek + stroom[1]) * sec]);
  const nieuw = zetStap(navigatie, loper, stap, [wx, wz]);
  const [echtX, echtZ] = [(nieuw.x - plek.x) / Math.max(sec, 1e-6), (nieuw.z - plek.z) / Math.max(sec, 1e-6)];
  const vooruit = echtX * wx + echtZ * wz;
  loper.plek = nieuw;
  const rem = Math.min(1, (loper.tempo * 1.25) / Math.max(0.01, Math.hypot(echtX, echtZ)));
  [loper.vx, loper.vz] = [echtX * rem, echtZ * rem];
  if (Math.hypot(echtX, echtZ) > 0.2) loper.hoek = draaiNaar(loper.hoek, Math.atan2(echtX, -echtZ), DRAAI_PER_SEC * sec);
  loper.stil = vooruit > loper.tempo * 0.15 ? 0 : loper.stil + sec;
  return loper.stil === 0 ? 'onderweg' : raakLos(navigatie, loper, ver);
}
