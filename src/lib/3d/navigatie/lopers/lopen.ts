import { klem, kortsteDraai } from '@/lib/rekenen/getal';
import type { Navigatie, Plaats, Vloer } from '../../wereld/typen';
import { isTrap, MAX_STAP_M } from '../staan';
import { tegenPoort } from '../vloeren/poort';
import type { Drukte } from './drukte';
import { STRAAL_M, type Loper } from './loper';

type Richting = readonly [x: number, z: number];

const KIJK_M = 2.4;
const VOORUIT_SEC = 1.6;
/** Zo smal maak je je als je achter een hoekje blijft haken; je blijft dan nog ruim van het spoor. */
const SMAL_M = 0.15;
const SMAL_SEC = 0.25;
/** Over een kiertje tussen twee vloeren stap je in één keer heen. */
const KIER_M = 0.2;
const KIJK_TRAP_M = 0.2;
const TRAAGHEID = 6;
const DRAAI_PER_SEC = 5;
/** Achter jouw rug draait de camera mee: een snelle draai voelt dan als een ruk. */
const DRAAI_SPELER_PER_SEC = 2.8;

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

export function draaiNaar(hoek: number, doel: number, hoogstens: number): number {
  return hoek + klem(kortsteDraai(doel - hoek), -hoogstens, hoogstens);
}

const opTrap = (navigatie: Navigatie, plek: Plaats): boolean => {
  const vloer = navigatie.vloerBij(plek);
  return vloer !== null && isTrap({ vloer });
};

/** Kom je zo op een trap terwijl je er alleen langs moet? */
const raaktTrap = (navigatie: Navigatie, plek: Plaats, naar: Plaats, doel: Plaats): boolean =>
  Math.abs(doel.y - plek.y) <= MAX_STAP_M && opTrap(navigatie, naar) && !opTrap(navigatie, plek) && !opTrap(navigatie, doel);

/** Wie langs een trap moet, gaat er niet op, ook niet als het druk is: dan loop je er schuin langs. */
function langsTrap(navigatie: Navigatie, loper: Loper, doel: Plaats, [dx, dz]: Richting): Richting {
  const { plek } = loper;
  const straks = (x: number, z: number) => {
    const ver = KIJK_TRAP_M / Math.max(0.001, Math.hypot(x, z));
    return navigatie.stap(plek, x * ver, z * ver, SMAL_M);
  };
  if (!raaktTrap(navigatie, plek, straks(dx, dz), doel)) return [dx, dz];
  for (const hoek of [0.5, -0.5, 1, -1, 1.5, -1.5, 2.2, -2.2]) {
    const [x, z] = [dx * Math.cos(hoek) - dz * Math.sin(hoek), dx * Math.sin(hoek) + dz * Math.cos(hoek)];
    if (!opTrap(navigatie, straks(x, z))) return [x, z];
  }
  return [0, 0];
}

/** Gewoon lopen; wie even stilvalt, maakt zich smal of stapt over een kiertje. */
function zetStap(navigatie: Navigatie, { plek, stil, straal = STRAAL_M }: Loper, [dx, dz]: Richting, [wx, wz]: Richting): Plaats {
  const vooruit = (naar: Plaats) => (naar.x - plek.x) * wx + (naar.z - plek.z) * wz;
  const genoeg = 0.3 * Math.hypot(dx, dz);
  const gewoon = navigatie.stap(plek, dx, dz, straal);
  if (stil < SMAL_SEC || vooruit(gewoon) > genoeg) return gewoon;
  const smal = navigatie.stap(plek, dx, dz, SMAL_M);
  if (vooruit(smal) > genoeg) return smal;
  // Langs een kier schuiven helpt niet; eroverheen stappen wel.
  const over = navigatie.stap(plek, wx * KIER_M, wz * KIER_M, SMAL_M);
  return vooruit(over) > KIER_M / 2 ? over : smal;
}

/** Een poortje dat voor een ander openstaat is niet voor jou, ook als anderen je die kant op duwen. */
function magPoortIn(navigatie: Navigatie, { plek, poort }: Loper, naar: Plaats): boolean {
  // Zonder `maakPoorten` let niemand op beurten.
  if (poort === undefined) return true;
  const vloer = navigatie.vloerBij(naar);
  if (!vloer?.poort || navigatie.vloerBij(plek) === vloer) return true;
  return poort?.poort.vloer === vloer && poort.fase === 'door';
}

/** Alleen wie aan de beurt is gaat een lift in, ook als anderen duwen. Wie voor een poortje wacht hoort er helemaal niet in. */
function magLiftIn(navigatie: Navigatie, { plek, lift, poort }: Loper, naar: Plaats): boolean {
  if (!poort && (!lift || lift.fase === 'instappen' || lift.fase === 'uitstappen')) return true;
  const inLift = (waar: Plaats): boolean => {
    const vloer = navigatie.vloerBij(waar);
    return vloer?.soort === 'lift' || (Boolean(poort) && vloer?.wachtbaar === true);
  };
  return !inLift(naar) || inLift(plek);
}

/** In een draaideur loopt niemand over het midden terug, ook niet als anderen duwen. */
const tegenVleugels = (navigatie: Navigatie, plek: Plaats, naar: Plaats): boolean => {
  const vloer = navigatie.vloerBij(plek);
  return vloer?.soort === 'deur' && vloer.stroom !== undefined && tegenPoort(vloer, plek, naar);
};

/**
 * Een roltrap neemt je altijd mee. Een draaideur helpt alleen de kant op die je zelf op wilt: wie er langs loopt of er net
 * weer uit stapt, laat zich niet naar binnen trekken.
 */
function meegenomen(vloer: Vloer | null, [wx, wz]: Richting): Richting {
  const [x, z] = vloer?.stroom ?? [0, 0];
  if (vloer?.soort !== 'deur') return [x, z];
  const mee = Math.max(0, x * wx + z * wz);
  return [wx * mee, wz * mee];
}

interface Loopwijze {
  drukte?: Drukte;
  /** Niet voorbij de plek schieten. */
  stop: boolean;
}

/** Eén stap naar een plek, om anderen heen. Houdt bij hoelang het niet opschiet. */
export function loopNaar(navigatie: Navigatie, loper: Loper, doel: Plaats, sec: number, { drukte, stop }: Loopwijze) {
  const { plek } = loper;
  const [dx, dz] = [doel.x - plek.x, doel.z - plek.z];
  const ver = Math.hypot(dx, dz) || 1;
  const [wx, wz] = [dx / ver, dz / ver];
  const [gx, gz] = drukte ? ontwijk(loper, wx, wz, drukte) : [wx * loper.tempo, wz * loper.tempo];
  const mee = Math.min(1, sec * TRAAGHEID);
  let [vx, vz] = [loper.vx + (gx - loper.vx) * mee, loper.vz + (gz - loper.vz) * mee];
  const teSnel = Math.hypot(vx, vz) / (loper.tempo * 1.25);
  if (teSnel > 1) [vx, vz] = [vx / teSnel, vz / teSnel];
  const rek = stop ? Math.min(1, ver / Math.max(0.01, Math.hypot(vx, vz) * sec)) : 1;
  const stroom = meegenomen(navigatie.vloerBij(plek), [wx, wz]);
  const stap = langsTrap(navigatie, loper, doel, [(vx * rek + stroom[0]) * sec, (vz * rek + stroom[1]) * sec]);
  const gezet = zetStap(navigatie, loper, stap, [wx, wz]);
  const mag = magLiftIn(navigatie, loper, gezet) && magPoortIn(navigatie, loper, gezet) && !tegenVleugels(navigatie, plek, gezet);
  const nieuw = mag ? gezet : plek;
  const [echtX, echtZ] = [(nieuw.x - plek.x) / Math.max(sec, 1e-6), (nieuw.z - plek.z) / Math.max(sec, 1e-6)];
  loper.plek = nieuw;
  const rem = Math.min(1, (loper.tempo * 1.25) / Math.max(0.01, Math.hypot(echtX, echtZ)));
  [loper.vx, loper.vz] = [echtX * rem, echtZ * rem];
  const draai = (loper.wensen?.overGrond ? DRAAI_SPELER_PER_SEC : DRAAI_PER_SEC) * sec;
  if (Math.hypot(echtX, echtZ) > 0.2) loper.hoek = draaiNaar(loper.hoek, Math.atan2(echtX, -echtZ), draai);
  loper.stil = echtX * wx + echtZ * wz > loper.tempo * 0.15 ? 0 : loper.stil + sec;
}
