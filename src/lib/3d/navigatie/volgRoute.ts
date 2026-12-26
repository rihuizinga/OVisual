import type { Navigatie, Plaats } from '../wereld/typen';
import type { Drukte, Omstander } from './drukte';
import { MAX_STAP_M } from './staan';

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
}

/** `vast`: er staat iets in de weg dat niet weggaat; vraag een nieuwe route of wacht. */
export type Voortgang = 'onderweg' | 'klaar' | 'vast';

const STRAAL_M = 0.3;
const KIJK_M = 2.4;
const VOORUIT_SEC = 1.6;
/** Zo precies kom je bij een punt, of je bent er vlak langs gelopen. */
const BIJ_PUNT_M = 0.12;
const LANGS_PUNT_M = 0.7;
const HAPER_SEC = 0.8;
const LIFT_MPS = 1.2;
const VAST_SEC = 4;
const TRAAGHEID = 6;
const DRAAI_PER_SEC = 5;

export const beginRoute = (plek: Plaats, route: readonly Plaats[], tempo = 1.35, hoek = 0): Loper =>
  ({ plek, route, volgende: 1, tempo, hoek, vx: 0, vz: 0, stil: 0, terug: false });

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

/** In een lift gaat alleen de hoogte omhoog of omlaag. */
function inLift(loper: Loper, doel: Plaats, sec: number): boolean {
  const { x, y, z } = loper.plek;
  const vorige = loper.route[loper.volgende - 1];
  if (!vorige || Math.hypot(doel.x - vorige.x, doel.z - vorige.z) > 0.8 || Math.abs(doel.y - vorige.y) < 1.5) return false;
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
  if (Math.abs(punt.y - plek.y) > MAX_STAP_M) return false;
  if (ver < BIJ_PUNT_M) return true;
  // Wie door anderen opzij is geduwd, hoeft niet terug naar het precieze punt.
  return ver < LANGS_PUNT_M && welke < route.length - 1 && vorige !== undefined && dx * (punt.x - vorige.x) + dz * (punt.z - vorige.z) < 0;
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
  const nieuw = navigatie.stap(plek, (vx * rek + stroom[0]) * sec, (vz * rek + stroom[1]) * sec, loper.straal ?? STRAAL_M);
  const [echtX, echtZ] = [(nieuw.x - plek.x) / Math.max(sec, 1e-6), (nieuw.z - plek.z) / Math.max(sec, 1e-6)];
  const vooruit = echtX * wx + echtZ * wz;
  loper.plek = nieuw;
  [loper.vx, loper.vz] = [echtX, echtZ];
  if (Math.hypot(echtX, echtZ) > 0.2) loper.hoek = draaiNaar(loper.hoek, Math.atan2(echtX, -echtZ), DRAAI_PER_SEC * sec);
  loper.stil = vooruit > loper.tempo * 0.15 ? 0 : loper.stil + sec;
  if (loper.stil > HAPER_SEC && loper.volgende > 1) loper.terug = true;
  return loper.stil > VAST_SEC ? 'vast' : 'onderweg';
}
