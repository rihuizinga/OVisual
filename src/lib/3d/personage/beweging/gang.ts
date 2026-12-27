import { klem, meng } from '@/lib/rekenen/getal';
import { BAL_Z, BOVENBEEN, ENKEL_Y, HEUP, HIEL_Z, ONDERBEEN } from '../vorm/skelet';
import { GEWOON, type Aard } from './aard';
import { zwaaiArmen } from './hand/zwaaien';
import { POSE, VOET, type Pose } from './pose';

const TAU = Math.PI * 2;
const BEEN = (BOVENBEEN + ONDERBEEN) * 0.998;
const [HIEL_OMHOOG, HIEL_LOS] = [0.34, -0.78];
/** Op een vlakke vloer rolt de voet bij het lopen verder af. */
const ROLT_AF = -1.4;
/** Zo ver in de zwaai staat vast waar de voet neerkomt. */
const KIEST = 0.25;
/** Hooguit zo ver naast zijn gewone plek komt een voet neer, in meters; verder zou het lijf ernaartoe moeten duiken. */
const REKT = 0.13;

const zacht = (van: number, tot: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - van) / (tot - van)));
  return t * t * (3 - 2 * t);
};

/**
 * De snelheid waar iemands pas en houding bij horen. Korte benen gaan bij dezelfde snelheid eerder rennen, maar minder dan
 * hun lengte: een kind neemt vooral vluggere stappen.
 */
export const gangtempo = (snelheid: number, schaal: number) => snelheid / Math.sqrt(schaal);

const [LOOPT_TOT, RENT_VAN] = [2.2, 2.5];
/** Van wandelen (0) naar rennen (1). */
export const rendeel = (snelheid: number) => zacht(LOOPT_TOT, RENT_VAN, snelheid);
/**
 * De snelheid waar pas en houding heen gaan. Half lopen en half rennen is door je knieën zakken, dus daar blijft niemand
 * hangen: wie loopt, blijft lopen tot 2,4 m/s, en wie rent, gaat pas onder 2,25 m/s weer lopen.
 */
export const kiesGang = (tempo: number, nu: number) =>
  tempo > (nu > (LOOPT_TOT + RENT_VAN) / 2 ? 2.25 : 2.4) ? Math.max(tempo, RENT_VAN) : Math.min(tempo, LOOPT_TOT);
/** Van rustig rennen (0) naar hard rennen (1): hielen, knieën, armen en schouders doen dan veel meer mee. */
const sprint = (snelheid: number) => zacht(3, 7, snelheid);
/** Meters per twee stappen: wie harder gaat, neemt grotere én snellere stappen, en bij heel vlug lopen vooral snellere. */
export function schrede(snelheid: number): number {
  const ren = rendeel(snelheid);
  const loop = 1.18 * Math.max(0.05, snelheid) ** 0.55 * (1 - 0.14 * zacht(1.72, 2.1, snelheid));
  return loop * (1 - ren) + (0.8 + 0.52 * snelheid - 0.16 * Math.max(0, snelheid - 4.2)) * ren;
}
/** Zo ver kan een been bij het rennen hooguit meelopen met de grond: wie harder gaat, staat dus korter. */
const REIKT = 0.7;
/** Rustig rennen gaat met een kortere stap op de grond: dan blijft de heup hoog en de knie bijna recht. */
const REIKT_RUSTIG = 0.6;
const draaft = (snelheid: number) => zacht(2.8, 4, snelheid);
/** Wie rent, landt vlak voor zijn heup en zet zich verder achter zich af. */
const NAAR_ACHTER = 0.055;
/** Wie loopt, heeft zijn heup voor het midden van zijn voeten: het voorste been komt dichtbij neer, het achterste zet af. */
const VOORUIT = 0.08;
/** Deel van de schrede dat een voet op de grond staat. */
export function staandeel(snelheid: number): number {
  const ren = rendeel(snelheid);
  return 0.62 * (1 - ren) + Math.min(0.36, meng(REIKT_RUSTIG, REIKT, draaft(snelheid)) / schrede(snelheid)) * ren;
}
/** Waar een staande voet is, vanaf het midden van het lijf naar achteren; `deel` loopt van neerzetten (0) tot loskomen. */
export const standplek = (deel: number, weg: number, ren: number) => (deel - 0.5) * weg + NAAR_ACHTER * ren;
/** Hier in de schrede staat links midden onder het lijf en zwaait rechts erlangs. */
export const naastElkaar = (snelheid: number) => staandeel(snelheid) / 2;

/** Voeten op echte treden. Alles is gezien vanuit het lijf, in de maat van het lijf. */
export interface Treden {
  /** Meters per twee stappen: een heel aantal treden. */
  pas: number;
  /** Hoogte van het blad waar iemand op `z` neerzet. */
  hoogte: (x: number, z: number) => number;
  /** Hoogte waarop links en rechts nu staan, of het laatst stonden. */
  staat: Float32Array;
  /** Waar links en rechts straks neerkomen. */
  komt: Float32Array;
  /** Hoe ver links en rechts verschoven staan om niet op een rand te landen, en straks komen te staan. */
  schuif: Float32Array;
  schuift: Float32Array;
  /** De gekozen landingsplek van links en rechts, en hoe ver het lijf sinds het vorige beeld vooruitging. */
  mik: Float32Array;
  stap: number;
  /** Zoveel hoger liggen de bladen dan bij een vaste trap, vergeleken met de vloer waar het lijf op loopt. */
  hoger: number;
  /** Hoeveel een voet op `z` moet opschuiven om met hiel en bal op hetzelfde blad te staan; liefst dezelfde kant op als `was`. */
  ruimte: (x: number, z: number, was: number) => number;
}

/** `plek` is waar de voet op de grond hoort; op een trap bepaalt die de hoogte, niet de enkel die eroverheen rolt. */
const enkel = { y: 0, z: 0, kantel: 0, plek: 0 };

/** Voet op de grond: rolt over hiel, zool en bal. Het punt dat de grond raakt, blijft precies liggen. */
function staandeVoet(deel: number, weg: number, nadruk: number, ren: number, wandelt = 0) {
  const plek = standplek(deel, weg, ren);
  // Wie rent, landt bijna op de hele voet.
  const hiel = HIEL_OMHOOG * (1 - 0.75 * ren) * (1 - zacht(0, 0.2, deel));
  const kantel = nadruk * (deel < 0.5 ? hiel : meng(HIEL_LOS * zacht(0.55, 1.08, deel), ROLT_AF * ((deel - 0.5) * 2) ** 3.2, wandelt));
  const draaipunt = kantel > 0 ? HIEL_Z : BAL_Z;
  const c = Math.cos(kantel);
  const s = Math.sin(kantel);
  enkel.y = ENKEL_Y * c + draaipunt * s;
  enkel.z = plek + draaipunt + ENKEL_Y * s - draaipunt * c;
  enkel.kantel = kantel;
  enkel.plek = plek;
}

/**
 * Van trede naar trede: omhoog eerst optillen en dan naar voren, omlaag andersom, zodat de schoen vrij blijft van de rand.
 * Wie rent, neemt meer treden tegelijk en stijgt en zakt geleidelijk; anders schiet de knie omhoog.
 */
function overDeRand(van: number, naar: number, w: number, ren: number): number {
  if (naar > van) return meng(van, naar, 1 - (1 - Math.min(1, w / (0.5 + 0.4 * ren))) ** 1.7);
  const deel = meng(zacht(0.5, 1, w), klem((w - 0.15) / 0.85, 0, 1) ** 1.3, ren);
  return van + (naar - van) * deel;
}

/**
 * Wie rent, zwaait niet ver door: de knie gaat naar voren en de voet blijft bij het lijf. Alleen vlak na het loskomen
 * en vlak voor het neerkomen beweegt de voet precies met de grond mee.
 */
const kortMee = (w: number) => (w - 1) * zacht(0.8, 1, w) + w * (1 - zacht(0, 0.2, w));

/** Kiest waar een voet in de lucht neerkomt: op één blad, niet half over de rand. */
function landOp(treden: Treden, kant: number, x: number, z: number, w: number) {
  // Halverwege de zwaai ligt de plek vast, ook als de pas zich nog aan de treden aanpast.
  const vast = treden.mik[kant]! + treden.stap - z;
  const schuif = w > KIEST && !Number.isNaN(vast) ? klem(vast, -REKT, REKT) : treden.ruimte(x, z, treden.schuift[kant]!);
  treden.mik[kant] = z + schuif;
  treden.schuift[kant] = schuif;
  treden.komt[kant] = treden.hoogte(x, z + schuif);
}

/** Niets verschoven. */
const LOS = { schuif: new Float32Array(2), opzij: new Float32Array(2), gier: new Float32Array(2) };

/** Vlak na het loskomen gaat de hiel bij het lopen nog even omhoog: zo buigt de knie in de zwaai en zwaait het been er kort langs. */
const HIEL_OP = 0.07;
const vlakNa = (w: number) => (w / 0.19) ** 2 * Math.exp(2 - w / 0.095);

function zetVoet(
  p: Pose,
  voet: number,
  fase: number,
  snelheid: number,
  helling: number,
  treden: Treden | null,
  aard: Aard,
  vast: typeof LOS,
) {
  const [ren, hard] = [rendeel(snelheid), sprint(snelheid)];
  const wandelt = (1 - ren) * aard.vrij;
  const pas = treden?.pas ?? schrede(snelheid) * aard.pas;
  const grond = staandeel(snelheid);
  const weg = pas * grond;
  const kant = voet === POSE.voetL ? 0 : 1;
  const kracht = Math.min(1, snelheid / 1.2);
  const steil = Math.min(1, Math.abs(helling) * 2);
  const x = (kant === 0 ? 1 : -1) * (0.022 + 0.022 * ren - aard.spoor * (1 - ren));
  const plat = treden ? 0.75 * steil : 0.7 * Math.min(1, Math.max(0, -helling) * 2);
  const nadruk = Math.min(1, 0.25 + snelheid * 0.62) * (1 - plat);
  let hoogte: number;
  if (fase < grond) {
    staandeVoet(fase / grond, weg, nadruk, ren, wandelt);
    hoogte = treden ? treden.staat[kant]! : -enkel.plek * helling;
    if (treden) enkel.z += treden.schuif[kant]!;
  } else {
    const w = (fase - grond) / (1 - grond);
    staandeVoet(1, weg, nadruk, ren, wandelt);
    const { y: y1, z: z1, kantel: k1, plek: plek1 } = enkel;
    staandeVoet(0, weg, nadruk, ren, wandelt);
    // Begint en eindigt met de snelheid van de grond, dus zonder schok bij het neerzetten.
    const mee = pas * (1 - grond);
    if (treden) landOp(treden, kant, (kant === 0 ? -1 : 1) * HEUP[0] + x, enkel.plek - (1 - w) * mee, w);
    const stijgt = treden ? treden.komt[kant]! - treden.staat[kant]! : 0;
    // Omhoog pas naar voren als de neus vrij is, omlaag al vóór het zakken voorbij de rand.
    const nieuw = zacht(0, 1, stijgt > 0.02 ? w ** 1.6 : stijgt < -0.02 ? w / 0.8 : w);
    const oud = 1 - nieuw;
    const duw = (w - nieuw + (kortMee(w) - w + nieuw) * 0.8 * ren) * mee;
    enkel.z = oud * z1 + nieuw * enkel.z + duw;
    enkel.plek = oud * plek1 + nieuw * enkel.plek + duw;
    if (treden) enkel.z += treden.schuif[kant]! + (treden.schuift[kant]! - treden.schuif[kant]!) * zacht(0, 1, w);
    // Wie rent, trekt de hiel vroeg omhoog en komt daarna laag aan.
    const vroeg = w ** (1 - 0.42 * ren);
    const boog = Math.sin(Math.PI * Math.min(1, vroeg * (1.15 - 0.15 * vroeg))) * (1 - 0.6 * ren * zacht(0.5, 0.9, w));
    const til = treden ? 0.035 + 0.025 * steil : 0.035 - 0.018 * wandelt + Math.abs(helling) * 0.22;
    // Op een trap blijven de voeten laag; anders komen de knieën tot de borst.
    const ruim = ren * (treden ? 1 - 0.85 * steil : 1);
    const hiel = (0.11 + 0.06 * draaft(snelheid) + 0.2 * hard) * ruim;
    enkel.y = y1 + (enkel.y - y1) * w + boog * (til + hiel) + wandelt * kracht * HIEL_OP * vlakNa(w);
    enkel.kantel = k1 + (enkel.kantel - k1) * zacht(0.15, 0.85, w) - ruim * (0.35 + 0.45 * hard) * boog;
    hoogte = treden ? overDeRand(treden.staat[kant]!, treden.komt[kant]!, w, ren) : -enkel.plek * helling;
  }
  p[voet + VOET.x] = x + (treden ? 0 : vast.opzij[kant]!);
  p[voet + VOET.y] = enkel.y + hoogte;
  p[voet + VOET.z] = enkel.z + (treden ? 0 : vast.schuif[kant]!);
  p[voet + VOET.kantel] = enkel.kantel;
  p[voet + VOET.draai] = 0.07 + aard.tenen * (1 - ren) + (treden ? 0 : (kant === 0 ? 1 : -1) * vast.gier[kant]!);
  p[voet + VOET.teen] = fase < grond ? Math.max(0, -enkel.kantel) : 0.15 * ren;
}

/** Hoe ver het bekken moet zakken zodat het been op de grond de voet haalt. */
function tekort(p: Pose, voet: number): number {
  const dz = p[voet + VOET.z]! - p[POSE.bekkenZ]!;
  const hoog = Math.sqrt(Math.max(0.05, BEEN * BEEN - dz * dz)) + p[voet + VOET.y]!;
  return HEUP[1] + p[POSE.bekkenY]! - hoog;
}

/** Vanaf hier in de zwaai zakt het lijf op een trap alvast naar de volgende trede. */
const VROEG = 0.3;
/** Dieper zakt het lijf op een trap niet, en wie hard gaat nog minder; een voet die dan niet bij de trede kan, komt iets later neer. */
const diepst = (snelheid: number) => 0.3 - 0.14 * zacht(1.35, 1.7, snelheid);
/** Zo ver kantelt een voet hooguit extra om op de tenen te komen. */
const TENEN = 0.2;
/** Haalt een been de grond niet, dan komt die voet recht omhoog en op de tenen, in plaats van schuin naar het lijf te schuiven. */
export function opTenen(p: Pose) {
  for (const voet of [POSE.voetL, POSE.voetR]) {
    const kort = tekort(p, voet);
    if (kort <= 0) continue;
    p[voet + VOET.y]! += kort;
    const kantelt = Math.min(TENEN, kort * 2);
    p[voet + VOET.kantel]! -= kantelt;
    p[voet + VOET.teen]! += kantelt;
  }
}

/** De hoogste stand van het bekken waarbij minstens één staande voet de grond haalt; geldt tot de volgende aanroep. */
export const steun = { hoogst: Infinity };
const VEER = 0.022;
/**
 * Hoogte van het bekken bij het rennen: het veert gelijkmatig, met zoveel knik in de knie dat het been de grond haalt
 * van neerzetten tot afzetten. Zo hoeft het lijf nooit ineens omlaag voor een voet.
 */
function renhoogte(snelheid: number, helling: number, bekkenZ: number, weg: number, nadruk: number, wieg: number): number {
  let basis = -0.03;
  for (let k = 0; k <= 4; k++) {
    staandeVoet(k / 4, weg, nadruk, 1);
    const dz = enkel.z - bekkenZ;
    const reikt = Math.sqrt(BEEN * BEEN - dz * dz) + enkel.y - enkel.plek * helling - HEUP[1];
    basis = Math.min(basis, reikt + VEER * Math.cos(2 * TAU * (k / 4 - 0.5) * staandeel(snelheid)));
  }
  return basis - VEER * wieg;
}

/** Hoeveel het lijf zich naar een been voegt: helemaal als het staat, en vloeiend los en weer vast in de lucht. */
function belast(fase: number, snelheid: number, opTrap: boolean, wandelt: number): number {
  const w = (fase - staandeel(snelheid)) / (1 - staandeel(snelheid));
  // Op een vlakke vloer trekt het achterste been het lijf niet omlaag: het voorste heeft het dan al overgenomen.
  const over = 1 - wandelt * zacht(0.8, 0.95, fase / staandeel(snelheid));
  if (w < 0) return over;
  // Wie rent, zweeft even: het lijf volgt een been dat al los is niet omlaag.
  const ren = rendeel(snelheid);
  // Op een trap zakt het lijf al naar de volgende trede toe terwijl het been nog onderweg is.
  if (opTrap) return 1 - zacht(0, 0.45, w) + zacht(VROEG, 1, w);
  return over * (1 - zacht(0, 0.45 - 0.2 * ren, w)) + zacht(0.6 + 0.2 * ren, 1, w);
}

/**
 * Eén moment van lopen of rennen. `helling` is meters omhoog per meter vooruit, zoals op een trap.
 * `vast` is hoe ver links en rechts verschoven staan om op hun plek te blijven als de pas verandert.
 */
export function zetGang(p: Pose, fase: number, snelheid: number, helling: number, treden: Treden | null = null, aard = GEWOON, vast = LOS) {
  const ren = rendeel(snelheid);
  const kracht = Math.min(1, snelheid / 1.2);
  const hard = sprint(snelheid);
  const wandelt = (1 - ren) * aard.vrij;
  p.fill(0);
  zetVoet(p, POSE.voetL, fase, snelheid, helling, treden, aard, vast);
  zetVoet(p, POSE.voetR, (fase + 0.5) % 1, snelheid, helling, treden, aard, vast);
  const midden = staandeel(snelheid) / 2;
  const wieg = Math.cos(2 * TAU * (fase - midden));
  p[POSE.bekkenX] = -0.02 * Math.cos(TAU * (fase - midden)) * (1 - 0.6 * ren);
  const veer = (0.014 - 0.01 * wandelt) * (wieg * kracht - 1) * aard.veer;
  p[POSE.bekkenY] = (treden?.hoger ?? 0) + veer * (1 - ren) + (-0.055 - 0.032 * wieg) * ren - Math.abs(helling) * 0.05;
  p[POSE.bekkenZ] = -0.03 * ren - VOORUIT * Math.min(1, snelheid / 1.3) * wandelt - Math.max(0, helling) * 0.06;
  const [kortL, kortR, grond] = [tekort(p, POSE.voetL), tekort(p, POSE.voetR), staandeel(snelheid)];
  const diep = treden ? diepst(snelheid) : Infinity;
  const mist = Math.min(fase < grond ? kortL : Infinity, (fase + 0.5) % 1 < grond ? kortR : Infinity);
  // Wie rent, zweeft; daar geldt de grens steeds minder.
  steun.hoogst = mist === Infinity ? Infinity : p[POSE.bekkenY]! - Math.min(diep, mist) + ren * 0.6;
  const links = kortL * belast(fase, snelheid, treden !== null, wandelt);
  const rechts = kortR * belast((fase + 0.5) % 1, snelheid, treden !== null, wandelt);
  p[POSE.bekkenY]! -= Math.min(diep, Math.max(0, links, rechts));
  if (ren > 0 && !treden) {
    const weg = schrede(snelheid) * aard.pas * grond;
    const veert = renhoogte(snelheid, helling, p[POSE.bekkenZ]!, weg, Math.min(1, 0.25 + snelheid * 0.62), wieg);
    p[POSE.bekkenY]! += (veert - p[POSE.bekkenY]!) * ren;
  }
  if (!treden) opTenen(p);
  p[POSE.bekkenKantel] = -0.05 - 0.12 * ren;
  p[POSE.bekkenDraai] = -0.09 * kracht * Math.cos(TAU * fase);
  p[POSE.bekkenRol] = -0.035 * kracht * aard.wieg * Math.cos(TAU * (fase - midden));
  p[POSE.schouders] = aard.schouders;
  p[POSE.rugBuig] = 0.02 + aard.rug * (1 - ren) - 0.12 * ren - Math.max(0, helling) * 0.34;
  p[POSE.rugDraai] = (0.19 + 0.13 * hard) * kracht * Math.cos(TAU * fase);
  p[POSE.rugRol] = 0.04 * kracht * aard.wieg * Math.cos(TAU * (fase - midden));
  p[POSE.hoofdKnik] = 0.03 - aard.rug * 0.8 * (1 - ren) + 0.2 * ren - (Math.abs(helling) > 0.15 ? 0.22 : 0);
  p[POSE.hoofdDraai] = -(0.09 + 0.13 * hard) * kracht * Math.cos(TAU * fase);
  p[POSE.wapper] = 0.12 * kracht + 0.25 * ren;
  zwaaiArmen(p, fase, snelheid, ren, hard, aard);
}
