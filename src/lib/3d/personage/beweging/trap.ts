import type { Stand } from '../../wereld/typen';
import { BAL_Z, BOT, HEUP, HIEL_Z } from '../vorm/skelet';
import { POSE, VOET, type Pose } from './pose';
import { matig, type Aard } from './aard';
import { B, BOTMAAT } from './gewrichten';
import { opTenen, schrede, steun, rendeel, staandeel, standplek, type Treden } from './gang';

/** De trap waar iemand op loopt of vlakbij is. */
export interface Trap {
  /** Hoogte van het blad op deze plek in de wereld; naast de trap de vloer daar. */
  hoogte: (x: number, z: number) => number;
  /** Hoogte en diepte van één trede, in meters. */
  optrede: number;
  aantrede: number;
}

/** Vanaf hier neemt iemand twee treden tegelijk, in meters per seconde. */
const TWEE_TEGELIJK = 1.15;
/** Plek van het lijf op een trede in de looprichting, van rand (0) tot rand (1), als de voet eronder midden op het blad staat. */
const MIDDEN = { omhoog: 0.3, omlaag: 0.32 } as const;
const STEIL = 0.12;

export function maakTraploop() {
  return {
    pas: 0,
    /** Hoe ver iemand zijn eigen gang gaat; op een trap 0. */
    vrij: 1,
    trap: null as Trap | null,
    /** Wereldhoogte van de voeten, en of ze al bekend zijn. */
    staat: new Float64Array([NaN, NaN]),
    komt: new Float64Array(2),
    schuif: new Float32Array(2),
    schuift: new Float32Array(2),
    mik: new Float32Array(2),
    /** Hoeveel een trede van een roltrap per beeld stijgt of daalt. */
    mee: 0,
    /** Hoogte van het bekken, in twee stappen glad gemaakt; NaN als iemand niet op een trap is. */
    bekken: new Float32Array(2).fill(NaN),
    /** Hoe ver de voeten van wie stilstaat verschoven zijn. */
    rust: new Float32Array(2),
    /** Waar links en rechts in de pas staan, gezien vanuit het lijf. */
    plek: new Float64Array(2),
    stond: [true, true],
  };
}
export type Traploop = ReturnType<typeof maakTraploop>;

const hier = { x: 0, y: 0, z: 0, hoek: 0, schaal: 1, trap: null as Trap | null };
const hoogte = (x: number, z: number) => {
  const { schaal, hoek } = hier;
  const c = Math.cos(hoek);
  const s = Math.sin(hoek);
  return (hier.trap!.hoogte(hier.x + (c * x - s * z) * schaal, hier.z + (s * x + c * z) * schaal) - hier.y) / schaal;
};
/** Hiel en bal, met een vingerbreed speling. */
const [ACHTER, VOOR] = [HIEL_Z + 0.02, BAL_Z - 0.02];
const opEenBlad = (x: number, z: number) => Math.abs(hoogte(x, z + ACHTER) - hoogte(x, z + VOOR)) < 0.03;
function ruimte(x: number, z: number, was: number): number {
  if (opEenBlad(x, z)) return 0;
  const liefst = was > 0 ? 1 : -1;
  // Eenmaal gekozen blijft de voet aan dezelfde kant van de rand; anders springt hij in de lucht.
  if (was !== 0) for (let weg = 0.01; weg <= 0.16; weg += 0.01) if (opEenBlad(x, z + liefst * weg)) return liefst * weg;
  for (let weg = 0.01; weg <= 0.13; weg += 0.01) {
    if (opEenBlad(x, z - weg)) return -weg;
    if (opEenBlad(x, z + weg)) return weg;
  }
  return 0;
}
const leeg = new Float32Array(2);
const treden: Treden = {
  pas: 1,
  hoogte,
  staat: new Float32Array(2),
  komt: new Float32Array(2),
  schuif: leeg,
  schuift: leeg,
  mik: leeg,
  stap: 0,
  ruimte,
};

const rest = (x: number, deel: number) => x - Math.round(x / deel) * deel;

/**
 * Hoe ver iemand op zijn trede is, van rand (0) tot rand (1) in de looprichting; NaN op een bordes.
 * Zoekt de rand zelf, want op een roltrap schuift die.
 */
function opTrede({ hoogte: blad, optrede, aantrede }: Trap, { x, z, hoek }: Stand): number {
  const [vx, vz] = [Math.sin(hoek), -Math.cos(hoek)];
  const nu = blad(x, z);
  const verder = (weg: number) => Math.abs(blad(x + vx * weg, z + vz * weg) - nu) > optrede / 2;
  if (!verder(aantrede)) return NaN;
  let [op, voorbij] = [0, aantrede];
  for (let k = 0; k < 6; k++) {
    const weg = (op + voorbij) / 2;
    if (verder(weg)) voorbij = weg;
    else op = weg;
  }
  return 1 - voorbij / aantrede;
}

/** Zet de pas gelijk aan de treden; geeft de nieuwe fase terug. */
export function volgTraploop(
  t: Traploop,
  h: Stand & { trap?: Trap },
  fase: number,
  snelheid: number,
  helling: number,
  schaal: number,
  sec: number,
  aard: Aard,
  /** De snelheid waar pas en houding nu bij horen. */
  tempo = snelheid,
) {
  t.trap = h.trap ?? null;
  const los = t.trap || Math.abs(helling) > STEIL ? 0 : 1;
  t.vrij += (los - t.vrij) * (1 - Math.exp(-sec * 6));
  const eigen = matig(aard, t.vrij).pas;
  const gewoon = schrede(tempo) * eigen;
  if (!t.trap) {
    t.pas = gewoon;
    t.staat.fill(NaN);
    t.schuif.fill(0);
    t.schuift.fill(0);
    t.mik.fill(NaN);
    // Het ritme hoort meteen bij de echte snelheid; de lengte van de pas volgt.
    return (fase + (snelheid / (schrede(snelheid) * eigen)) * sec) % 1;
  }
  const { aantrede } = t.trap;
  const opTrap = Math.abs(helling) > STEIL;
  const tegelijk = snelheid * schaal > TWEE_TEGELIJK ? 2 : 1;
  const doel = opTrap ? (2 * tegelijk * aantrede) / schaal : gewoon;
  if (t.pas === 0) t.pas = gewoon;
  t.pas += (doel - t.pas) * (1 - Math.exp(-sec * 7));
  const nieuw = fase + (snelheid / t.pas) * sec;
  if (!opTrap) return nieuw % 1;
  // Waar het lijf op de trede is, zegt waar in de pas je hoort te zijn.
  const deel = opTrede(t.trap, h);
  if (Number.isNaN(deel)) return nieuw % 1;
  const hoort = staandeel(tempo) / 2 + (deel - (helling > 0 ? MIDDEN.omhoog : MIDDEN.omlaag)) / (2 * tegelijk);
  return (nieuw + rest(hoort - nieuw, 1 / (2 * tegelijk)) * (1 - Math.exp(-sec * 3)) + 1) % 1;
}

/** De treden gezien vanuit het lijf, of null als er geen trap is. Alleen geldig voor de persoon van dit moment. */
export function zoekTreden(t: Traploop, h: Stand, fase: number, tempo: number, schaal: number, stap: number): Treden | null {
  if (!t.trap) return null;
  Object.assign(hier, { x: h.x, y: h.y, z: h.z, hoek: h.hoek, schaal, trap: t.trap });
  Object.assign(treden, { pas: t.pas, schuif: t.schuif, schuift: t.schuift, mik: t.mik, stap });
  const grond = staandeel(tempo);
  for (let kant = 0; kant < 2; kant++) {
    const eigen = (fase + kant * 0.5) % 1;
    const staat = eigen < grond;
    const plek = staat ? standplek(eigen / grond, t.pas * grond, rendeel(tempo)) : 0;
    if (Number.isNaN(t.staat[kant]!)) {
      t.staat[kant] = h.y + hoogte((kant === 0 ? -1 : 1) * 0.09, plek) * schaal;
    } else if (staat && !t.stond[kant]) {
      t.staat[kant] = t.komt[kant]!;
      t.schuif[kant] = t.schuift[kant]!;
      t.schuift[kant] = 0;
    } else if (staat) {
      // Past de pas zich aan de treden aan, dan blijft de voet die staat toch precies liggen.
      const vast = t.schuif[kant]! + stap - (plek - t.plek[kant]!);
      t.schuif[kant] = Math.min(0.2, Math.max(-0.2, vast));
      // Op een roltrap gaat het blad onder de voet omhoog of omlaag; een sprong is een andere trede en telt niet.
      const blad = h.y + hoogte((kant === 0 ? -1 : 1) * 0.09, plek + t.schuif[kant]!) * schaal;
      const verschil = blad - t.staat[kant]!;
      t.mee = Math.abs(verschil) < t.trap.optrede * 0.3 ? verschil : 0;
      t.staat[kant]! += t.mee;
    } else t.staat[kant]! += t.mee;
    t.plek[kant] = plek;
    t.stond[kant] = staat;
    treden.staat[kant] = (t.staat[kant]! - h.y) / schaal;
  }
  return treden;
}

/** Zo stevig veert het lijf mee met de treden: hoger volgt vlugger. */
const VEERT = 30;
/** Laat het lijf op een trap geleidelijk zakken en stijgen, in plaats van bij elke trede een schok. */
export function dempBekken(t: Traploop, p: Pose, sec: number) {
  const hoog = p[POSE.bekkenY]!;
  if (!t.trap || Number.isNaN(t.bekken[0]!)) t.bekken.fill(t.trap ? hoog : NaN);
  if (!t.trap) return;
  const deel = 1 - Math.exp(-sec * VEERT);
  t.bekken[0]! += (hoog - t.bekken[0]!) * deel;
  t.bekken[1]! += (t.bekken[0]! - t.bekken[1]!) * deel;
  t.bekken[1] = Math.min(t.bekken[1]!, steun.hoogst);
  p[POSE.bekkenY] = t.bekken[1]! + (hoog - t.bekken[1]!) * t.vrij;
  opTenen(p);
}

/** Wie op een trap stilstaat, zet de voeten op de trede in plaats van op de schuine lijn. */
export function staOpTreden(t: Traploop, p: Pose, h: Stand & { trap?: Trap }, schaal: number, sec: number) {
  if (!h.trap) return void t.rust.fill(0);
  Object.assign(hier, { x: h.x, y: h.y, z: h.z, hoek: h.hoek, schaal, trap: h.trap });
  const hooguit = sec * 0.5;
  for (let kant = 0; kant < 2; kant++) {
    const z = (kant === 0 ? POSE.voetL : POSE.voetR) + VOET.z;
    const nodig = ruimte((kant === 0 ? -1 : 1) * HEUP[0], p[z]!, t.rust[kant]!) - t.rust[kant]!;
    t.rust[kant]! += Math.min(hooguit, Math.max(-hooguit, nodig));
    p[z]! += t.rust[kant]!;
  }
  const links = hoogte(-HEUP[0], p[POSE.voetL + VOET.z]!);
  const rechts = hoogte(HEUP[0], p[POSE.voetR + VOET.z]!);
  p[POSE.voetL + VOET.y]! += links;
  p[POSE.voetR + VOET.y]! += rechts;
  p[POSE.bekkenY]! += Math.min(links, rechts);
}

/** Wereldhoogte van de vloer onder links (0) of rechts (1), voor de schaduw onder de voet. */
export function vloerOnder(t: Traploop, h: Stand & { trap?: Trap }, kant: 0 | 1, loopt: boolean): number {
  if (!h.trap) return h.y;
  if (loopt && t.stond[kant]) return t.staat[kant]!;
  // Een voet in de lucht heeft zijn schaduw op het blad eronder, niet al op de trede waar hij heen gaat.
  const voet = (kant === 0 ? BOT.voetL : BOT.voetR) * BOTMAAT;
  return h.trap.hoogte(B[voet + 3]!, B[voet + 11]!);
}

/** Onthoudt waar de voeten gaan landen, voor het volgende beeld. */
export function onthoudTreden(t: Traploop, h: Stand, schaal: number) {
  for (let kant = 0; kant < 2; kant++) t.komt[kant] = h.y + treden.komt[kant]! * schaal;
}
