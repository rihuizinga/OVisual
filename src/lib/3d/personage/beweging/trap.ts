import { klem } from '@/lib/rekenen/getal';
import type { Stand } from '../../wereld/typen';
import { BAL_Z, BOT, HEUP, HIEL_Z } from '../vorm/skelet';
import { POSE, VOET, type Pose } from './pose';
import { matig, type Aard } from './aard';
import { B, BOTMAAT } from './gewrichten';
import { bovenDeLijn, opTrede, type Trap } from './treden/trede';
import { opTenen, steun, type Treden } from './gang';
import { schrede, rendeel, staandeel, standplek } from './lopen/tempo';

export type { Trap };

/** Zoveel stappen per seconde zet iemand hooguit, van zoveel meter; wie harder gaat, slaat treden over. */
const [VLUGST, VERST] = [6, 0.9];
const tredenPerStap = (snelheid: number, aantrede: number, schaal: number) =>
  Math.max(1, Math.min(Math.floor((VERST * schaal) / aantrede), Math.ceil(snelheid / aantrede / VLUGST)));
/** Plek van het lijf op een trede in de looprichting, van rand (0) tot rand (1), als de voet eronder midden op het blad staat. */
const MIDDEN = { omhoog: 0.3, omlaag: 0.32 } as const;
const STEIL = 0.12;
/** Zo snel schuifelt een voet van een rand af, zakt hij daarna naar de trede, en stapt hij op een hogere, in meters per seconde. */
const [SCHUIFEL, ZAKT, STAPT] = [0.25, 0.8, 2.4];
/** Zo ver staat een voet op een trap hooguit van zijn gewone plek. */
const UITERST = 0.28;
/** Zo vlug komt het lijf mee omhoog als de voeten van wie stilstaat een trede hoger komen. */
const KOMT_MEE = 9;

export function maakTraploop() {
  return {
    pas: 0,
    /** Hoe ver iemand zijn eigen gang gaat; op een trap 0. */
    vrij: 1,
    /** Alleen gevuld tijdens het rekenen aan een beeld. */
    trap: null as Trap | null,
    /** Wereldhoogte van de voeten. */
    staat: new Float64Array([NaN, NaN]),
    komt: new Float64Array(2),
    /** Het blad onder elke voet, het vorige beeld. */
    onder: new Float64Array(2),
    schuif: new Float32Array(2),
    schuift: new Float32Array(2),
    mik: new Float32Array(2),
    /** Hoeveel de bladen hier hoger liggen dan bij een vaste trap; op een roltrap steken ze boven de schuine lijn uit. */
    hoger: 0,
    /** Hoeveel een trede van een roltrap per beeld stijgt of daalt. */
    mee: 0,
    sec: 0,
    /** Hoogte van het bekken, in twee stappen glad gemaakt; NaN als iemand niet op een trap is. */
    bekken: new Float32Array(2).fill(NaN),
    /** Hoe hoog het bekken het vorige beeld hing, of dat op een trap was, en hoeveel er nog van de overgang over is. */
    hing: NaN,
    was: false,
    over: 0,
    /** Hoe ver de voeten van wie stilstaat verschoven zijn. */
    rust: new Float32Array(2),
    /** Wereldhoogte van die voeten, en van het blad eronder het vorige beeld. */
    rustHoogte: new Float64Array([NaN, NaN]),
    blad: new Float64Array(2),
    lijf: 0,
    kiest: new Float32Array(2),
    /** Waar links en rechts in de pas staan, gezien vanuit het lijf. */
    plek: new Float64Array(2),
    stond: [true, true],
  };
}
export type Traploop = ReturnType<typeof maakTraploop>;

const hier = { x: 0, y: 0, z: 0, hoek: 0, schaal: 1, trap: null as Trap | null };
const hoogte = (x: number, z: number) => {
  const { schaal, hoek } = hier;
  const [c, s] = [Math.cos(hoek), Math.sin(hoek)];
  return (hier.trap!.hoogte(hier.x + (c * x - s * z) * schaal, hier.z + (s * x + c * z) * schaal) - hier.y) / schaal;
};
/** Hiel en bal, met een vingerbreed speling. */
const [ACHTER, VOOR] = [HIEL_Z + 0.02, BAL_Z - 0.02];
const hoogsteBlad = (x: number, z: number) => Math.max(hoogte(x, z + ACHTER), hoogte(x, z + VOOR));
const opEenBlad = (x: number, z: number) => Math.abs(hoogte(x, z + ACHTER) - hoogte(x, z + VOOR)) < 0.03;
/** De kant van de hoogste trede: naar voren of naar achteren. */
const naarHoog = (x: number, z: number) => (hoogte(x, z + ACHTER) > hoogte(x, z + VOOR) ? 0.01 : -0.01);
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
const treden: Treden = {
  pas: 1,
  hoogte: hoogsteBlad,
  staat: new Float32Array(2),
  komt: new Float32Array(2),
  schuif: new Float32Array(2),
  schuift: new Float32Array(2),
  mik: new Float32Array(2),
  stap: 0,
  hoger: 0,
  ruimte,
};

const rest = (x: number, deel: number) => x - Math.round(x / deel) * deel;

/** Laat het lijf rustig naar de hoogte van de treden gaan; geeft de fase terug. */
function laatZakken(t: Traploop, hoger: number, sec: number, fase: number): number {
  t.hoger += (hoger - t.hoger) * (1 - Math.exp(-sec * WENT));
  return fase % 1;
}

/** Zet de pas gelijk aan de treden; geeft de nieuwe fase terug. */
export function volgTraploop(
  t: Traploop,
  h: Stand,
  fase: number,
  snelheid: number,
  helling: number,
  schaal: number,
  sec: number,
  aard: Aard,
  /** De snelheid waar pas en houding nu bij horen, en waar ze heen gaan. */
  tempo: number,
  straks: number,
) {
  t.sec = sec;
  const los = t.trap || Math.abs(helling) > STEIL ? 0 : 1;
  t.vrij += (los - t.vrij) * (1 - Math.exp(-sec * 6));
  const eigen = matig(aard, t.vrij).pas;
  const gewoon = schrede(tempo) * eigen;
  if (!t.trap) {
    t.hoger = 0;
    t.pas = gewoon;
    t.staat.fill(NaN);
    t.schuif.fill(0);
    t.schuift.fill(0);
    t.mik.fill(NaN);
    // Het ritme hoort meteen bij de echte snelheid; de lengte van de pas volgt.
    return (fase + (snelheid / (schrede(straks) * eigen)) * sec) % 1;
  }
  const { aantrede } = t.trap;
  const opTrap = Math.abs(helling) > STEIL;
  const tegelijk = tredenPerStap(snelheid * schaal, aantrede, schaal);
  const doel = opTrap ? (2 * tegelijk * aantrede) / schaal : gewoon;
  if (t.pas === 0) t.pas = gewoon;
  t.pas += (doel - t.pas) * (1 - Math.exp(-sec * 20));
  const nieuw = fase + (snelheid / t.pas) * sec;
  if (!opTrap) return laatZakken(t, 0, sec, nieuw);
  // Waar het lijf op de trede is, zegt waar in de pas je hoort te zijn.
  const deel = opTrede(t.trap, h);
  if (Number.isNaN(deel)) return laatZakken(t, 0, sec, nieuw);
  // Omlaag niet: dan moet een been juist naar beneden reiken.
  laatZakken(t, helling > 0 ? bovenDeLijn(t.trap, h, deel) / schaal : 0, sec, nieuw);
  const hoort = staandeel(tempo) / 2 + (deel - (helling > 0 ? MIDDEN.omhoog : MIDDEN.omlaag)) / (2 * tegelijk);
  return (nieuw + rest(hoort - nieuw, 1 / (2 * tegelijk)) * (1 - Math.exp(-sec * 3)) + 1) % 1;
}

/** Zoveel stijgt of daalt een blad hooguit per beeld; meer is een andere trede. */
const ZELFDE = 0.02;
/** Laat een staande voet meegaan met zijn blad van een roltrap, en van een rand af schuifelen die eronder opkomt. */
function volgBlad(t: Traploop, h: Stand, kant: number, plek: number, schaal: number, nieuw: boolean) {
  const x = (kant === 0 ? -1 : 1) * 0.09;
  const z = plek + t.schuif[kant]!;
  const [achter, voor] = [h.y + hoogte(x, z + ACHTER) * schaal, h.y + hoogte(x, z + VOOR) * schaal];
  const [hoog, laag] = [Math.max(achter, voor), Math.min(achter, voor)];
  const was = nieuw ? t.staat[kant]! : t.onder[kant]!;
  // Tikt hij een hogere trede alleen aan, dan blijft hij op zijn eigen blad.
  const blad = hoog - laag > t.trap!.optrede * 0.6 && Math.abs(hoog - was) >= ZELFDE && Math.abs(laag - was) < ZELFDE ? laag : hoog;
  t.mee = !nieuw && Math.abs(blad - was) < ZELFDE ? blad - was : 0;
  t.onder[kant] = blad;
  t.staat[kant]! += t.mee;
  t.staat[kant]! += klem(blad - t.staat[kant]!, -t.sec * ZAKT, t.sec * STAPT);
  if (hoog - laag < 0.03) return;
  t.schuif[kant] = klem(t.schuif[kant]! + (blad === voor ? -1 : 1) * t.sec * SCHUIFEL, -UITERST, UITERST);
}

/** De treden gezien vanuit het lijf, of null als er geen trap is. Alleen geldig voor de persoon van dit moment. */
export function zoekTreden(t: Traploop, h: Stand, fase: number, tempo: number, schaal: number, stap: number): Treden | null {
  if (!t.trap) return null;
  Object.assign(hier, { x: h.x, y: h.y, z: h.z, hoek: h.hoek, schaal, trap: t.trap });
  Object.assign(treden, { pas: t.pas, schuif: t.schuif, schuift: t.schuift, mik: t.mik, stap, hoger: t.hoger });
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
      volgBlad(t, h, kant, plek, schaal, true);
    } else if (staat) {
      // Past de pas zich aan de treden aan, dan blijft de voet die staat toch precies liggen.
      t.schuif[kant] = klem(t.schuif[kant]! + stap - (plek - t.plek[kant]!), -UITERST, UITERST);
      volgBlad(t, h, kant, plek, schaal, false);
    } else t.staat[kant]! += t.mee;
    t.plek[kant] = plek;
    t.stond[kant] = staat;
    treden.staat[kant] = (t.staat[kant]! - h.y) / schaal;
  }
  return treden;
}

/** Zo stevig veert het lijf mee met de treden: hoger volgt vlugger. Wie rent, houdt het hoofd rustig en veert half zo stevig. */
const VEERT = 30;
/** Zo vlug went het lijf aan de hoogte van een trap, en weer aan die van de vloer. */
const WENT = 9;
/** Laat het lijf op een trap geleidelijk zakken en stijgen, in plaats van bij elke trede een schok. */
export function dempBekken(t: Traploop, p: Pose, sec: number, ren: number) {
  // Bij een trap hoort een andere hoogte dan op de vloer; dat verschil loopt weg in plaats van te springen.
  if ((t.trap !== null) !== t.was) t.over = Number.isNaN(t.hing) ? 0 : t.hing - p[POSE.bekkenY]!;
  t.was = t.trap !== null;
  t.over *= Math.exp(-sec * WENT);
  dempOpTrap(t, p, sec, ren);
  t.hing = p[POSE.bekkenY]! += t.over;
  opTenen(p);
}

function dempOpTrap(t: Traploop, p: Pose, sec: number, ren: number) {
  const hoog = p[POSE.bekkenY]!;
  if (!t.trap || Number.isNaN(t.bekken[0]!)) t.bekken.fill(t.trap ? hoog : NaN);
  if (!t.trap) return;
  const deel = 1 - Math.exp(-sec * (VEERT * (1 - 0.5 * ren)));
  t.bekken[0]! += (hoog - t.bekken[0]!) * deel;
  t.bekken[1]! += (t.bekken[0]! - t.bekken[1]!) * deel;
  t.bekken[1] = Math.min(t.bekken[1]!, steun.hoogst);
  p[POSE.bekkenY] = t.bekken[1]! + (hoog - t.bekken[1]!) * t.vrij;
}

/** Hoe hoog een stilstaande voet staat: hij gaat met het blad mee, en zakt rustig als hij van een rand af schuifelt. */
function zakNaar(t: Traploop, kant: 0 | 1, y: number, z: number, schaal: number, sec: number): number {
  const blad = y + hoogsteBlad((kant === 0 ? -1 : 1) * HEUP[0], z) * schaal;
  const was = t.rustHoogte[kant]!;
  if (Number.isNaN(was)) t.rustHoogte[kant] = blad;
  else {
    const stijgt = blad - t.blad[kant]!;
    const mee = was + (Math.abs(stijgt) < 0.05 ? stijgt : 0);
    t.rustHoogte[kant] = mee + klem(blad - mee, -sec * ZAKT, sec * STAPT);
    if (kant === 0) t.mee = mee - was;
  }
  t.blad[kant] = blad;
  return (t.rustHoogte[kant]! - y) / schaal;
}

/** Wie op een trap stilstaat, zet de voeten op de trede. Wie loopt, onthoudt geen trede: die is bij het stoppen allang voorbij. */
export function staOpTreden(t: Traploop, p: Pose, h: Stand & { trap?: Trap }, schaal: number, sec: number, loopt = false) {
  if (loopt) t.rustHoogte.fill(NaN);
  const nieuw = Number.isNaN(t.rustHoogte[0]!);
  if (!h.trap) {
    t.rust.fill(0);
    t.kiest.fill(0);
    return void t.rustHoogte.fill(NaN);
  }
  Object.assign(hier, { x: h.x, y: h.y, z: h.z, hoek: h.hoek, schaal, trap: h.trap });
  const hooguit = sec * SCHUIFEL;
  for (let kant = 0; kant < 2; kant++) {
    const z = (kant === 0 ? POSE.voetL : POSE.voetR) + VOET.z;
    const x = (kant === 0 ? -1 : 1) * HEUP[0];
    const nu = p[z]! + t.rust[kant]!;
    // Schuifelt naar de hoogste trede, want daar staat hij al op; anders zakt iemand ineens een trede.
    if (!opEenBlad(x, nu)) t.kiest[kant] = naarHoog(x, nu);
    const nodig = ruimte(x, p[z]!, t.kiest[kant]! || t.rust[kant]!) - t.rust[kant]!;
    t.rust[kant]! += Math.min(hooguit, Math.max(-hooguit, nodig));
    p[z]! += t.rust[kant]!;
  }
  const links = zakNaar(t, 0, h.y, p[POSE.voetL + VOET.z]!, schaal, sec);
  const rechts = zakNaar(t, 1, h.y, p[POSE.voetR + VOET.z]!, schaal, sec);
  p[POSE.voetL + VOET.y]! += links;
  p[POSE.voetR + VOET.y]! += rechts;
  // Met de band mee, rustig omhoog, en meteen omlaag: anders haalt een been de vloer niet.
  const laagst = Math.min(t.rustHoogte[0]!, t.rustHoogte[1]!);
  const lijf = t.lijf + t.mee;
  t.lijf = nieuw || lijf > laagst ? laagst : lijf + (laagst - lijf) * (1 - Math.exp(-sec * KOMT_MEE));
  p[POSE.bekkenY]! += (t.lijf - h.y) / schaal;
}

/** Wereldhoogte van de vloer onder links (0) of rechts (1), voor de schaduw onder de voet. */
export function vloerOnder(t: Traploop, h: Stand & { trap?: Trap }, kant: 0 | 1, loopt: boolean): number {
  if (!h.trap) return h.y;
  if (loopt && t.stond[kant]) return t.staat[kant]!;
  // Een voet in de lucht heeft zijn schaduw op het blad eronder, niet al op de trede waar hij heen gaat.
  const voet = (kant === 0 ? BOT.voetL : BOT.voetR) * BOTMAAT;
  return h.trap.hoogte(B[voet + 3]!, B[voet + 11]!);
}

/** Begint een beeld op de trap waar iemand nu is. */
export function begintOpTrap(t: Traploop, h: { trap?: Trap }) {
  t.trap = h.trap ?? null;
}

/** Na elk beeld: laat de trap los. Anders blijft een heel station in het geheugen als de speler er allang weg is. */
export function laatTrapLos(t: Traploop) {
  t.trap = hier.trap = null;
}

/** Onthoudt waar de voeten gaan landen, voor het volgende beeld. */
export function onthoudTreden(t: Traploop, h: Stand, schaal: number) {
  for (let kant = 0; kant < 2; kant++) t.komt[kant] = h.y + treden.komt[kant]! * schaal;
}
