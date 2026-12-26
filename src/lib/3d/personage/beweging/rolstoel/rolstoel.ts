import { klem, kortsteDraai, meng, vloeiend } from '@/lib/rekenen/getal';
import type { Gebaar } from '../../../wereld/typen';
import { BOT, ENKEL_Y } from '../../vorm/skelet';
import type { V3 } from '../../vorm/veld';
import { reikMetHand, zetVoorwerp } from '../botten';
import type { Drager, Personagehouding } from '../hand/drager';
import { ARM, POSE, VOET, type Pose } from '../pose';
import { zetZitten } from '../zitten/zitten';

/** Maten van de stoel in meters. Het midden tussen de achterwielen, op de grond, is de plek van wie erin zit; -z is vooruit. */
export const STOELMAAT = {
  zitting: 0.5,
  wiel: 0.3,
  hoepel: 0.262,
  /** Van het midden tot een wiel, en tot de hoepel eraan. */
  spoor: 0.255,
  hoepelspoor: 0.292,
  voetplaat: 0.115,
  handvat: { x: 0.2, y: 0.93, z: 0.205 },
} as const;
/** Zo ver achter de plek van de stoel loopt wie hem duwt. */
export const DUWT_OP_M = 0.62;

/** Een kind heeft een kleinere stoel. */
const maatVan = (schaal: number) => (schaal < 0.85 ? 0.82 : 1);

/** Eén slag: de hand gaat een stuk met de hoepel mee, laat los en haalt boven langs de volgende slag. In meters en radialen. */
const SLAG = { weg: 1.1, van: -0.35, tot: 0.68 } as const;
/** Hoe ver het wiel draait in een hele slag, en welk deel daarvan de hand meegaat. */
const RONDGANG = SLAG.weg / STOELMAAT.wiel;
export const PAKT = (SLAG.tot - SLAG.van) / RONDGANG;
/** Van de pols tot de hoepel die in de vingers ligt. */
const GREEP_M = 0.07;
const LOS_M = 0.04;
/** Een stoel die harder gaat dan iemand zegt te rijden, staat in iets dat zelf rijdt. */
const RUIM = 1.5;
const [RIJDT_MS, BEGIN_S] = [0.06, 0.3];
const NAAR_BUITEN: V3 = [0.5, 0.1, 1];

/** Wat iemand zittend in een rolstoel niet doet. */
const STAAT: ReadonlySet<Gebaar> = new Set<Gebaar>(['lopen', 'rennen', 'wachten', 'vliegen', 'zitten', 'fietsen', 'schoonmaken']);

export function maakRolstoel() {
  return {
    /** 1 als iemand in een rolstoel zit. */
    zit: 0,
    /** Hoe ver de handen aan de hoepels zijn, en van wie duwt aan de handvatten. */
    rijdt: 0,
    duwt: 0,
    /** Links en rechts: hoe ver het wiel is gedraaid, en waar de hand in zijn slag is. */
    wiel: new Float64Array(2),
    slag: new Float64Array(2),
    was: { x: 0, z: 0, hoek: 0 },
    houding: { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'staan', snelheid: 0 } as Personagehouding,
  };
}
export type Rolstoel = ReturnType<typeof maakRolstoel>;

const rond = (fase: number) => ((fase % 1) + 1) % 1;

/** De hoek van de hand op de hoepel, van recht boven naar voren. Aan het begin en eind van een slag gaat hij even hard als het wiel. */
export function handhoek(fase: number): number {
  if (fase < PAKT) return SLAG.van + fase * RONDGANG;
  const w = (fase - PAKT) / (1 - PAKT);
  const vaart = RONDGANG * (1 - PAKT);
  const [w2, w3] = [w * w, w * w * w];
  return (2 * w3 - 3 * w2 + 1) * SLAG.tot + (w3 - 2 * w2 + w) * vaart + (3 * w2 - 2 * w3) * SLAG.van + (w3 - w2) * vaart;
}
/** Hoe ver de hand los is van de hoepel. */
const lift = (fase: number) => (fase < PAKT ? 0 : Math.sin((Math.PI * (fase - PAKT)) / (1 - PAKT)));

/** Rijdt iemand rechtuit, dan gaan beide handen weer gelijk. Alleen een hand die los is, haalt in: de andere zou slippen. */
function samen(r: Rolstoel, weg: number) {
  const scheelt = kortsteDraai((r.slag[0]! - r.slag[1]!) * Math.PI * 2) / (Math.PI * 2);
  if (Math.abs(scheelt) < 0.002) return;
  const kant = lift(r.slag[1]!) > lift(r.slag[0]!) ? 1 : 0;
  if (lift(r.slag[kant]!) === 0) return;
  const stap = klem((kant === 1 ? 1 : -1) * scheelt, -weg, weg);
  const nieuw = r.slag[kant]! + stap;
  r.slag[kant] = klem(nieuw, PAKT, 0.9999);
}

function rol(r: Rolstoel, h: Personagehouding, sec: number, maat: number) {
  const [dx, dz, draai] = [h.x - r.was.x, h.z - r.was.z, kortsteDraai(h.hoek - r.was.hoek)];
  const ruim = h.snelheid * sec * RUIM;
  const vooruit = klem(Math.sin(h.hoek) * dx - Math.cos(h.hoek) * dz, -ruim, ruim);
  const opzij = Math.abs(draai) < 1 ? draai * STOELMAAT.spoor * maat : 0;
  const hard = sec > 0 ? (Math.abs(vooruit + opzij) + Math.abs(vooruit - opzij)) / 2 / sec : 0;
  const zelf = hard > RIJDT_MS && !h.geduwd;
  if (zelf && r.rijdt === 0) r.slag.fill(0);
  r.rijdt = klem(r.rijdt + (zelf ? sec : -sec) / BEGIN_S, 0, 1);
  for (const kant of [0, 1]) {
    const weg = (vooruit + (kant === 0 ? opzij : -opzij)) / maat;
    r.wiel[kant] = (r.wiel[kant]! + weg / STOELMAAT.wiel) % (Math.PI * 2);
    r.slag[kant] = rond(r.slag[kant]! + weg / SLAG.weg);
  }
  if (zelf && Math.abs(opzij) < Math.abs(vooruit) * 0.2) samen(r, (Math.abs(vooruit) / SLAG.weg) * 0.4);
}

/** Houdt de wielen bij. Geeft de houding terug waar het lijf verder mee werkt: wie in een rolstoel zit, loopt en staat niet. */
export function volgRolstoel(
  r: Rolstoel, h: Personagehouding, sec: number, { rolstoel, schaal }: Drager, meteen: boolean,
): Personagehouding {
  r.zit = rolstoel ? 1 : 0;
  const duwt = h.duwt && !rolstoel ? 1 : 0;
  r.duwt = meteen ? duwt : klem(r.duwt + (duwt ? sec : -sec) / BEGIN_S, 0, 1);
  if (rolstoel) {
    if (!meteen) rol(r, h, sec, maatVan(schaal));
    const { houding: uit } = r;
    [uit.x, uit.y, uit.z, uit.hoek, uit.blik, uit.gezicht] = [h.x, h.y, h.z, h.hoek, h.blik, h.gezicht];
    [uit.reik, uit.lezer, uit.scan] = [h.reik, h.lezer, h.scan];
    uit.gebaar = STAAT.has(h.gebaar) ? 'staan' : h.gebaar;
    [r.was.x, r.was.z, r.was.hoek] = [h.x, h.z, h.hoek];
    return uit;
  }
  return h;
}

/** Beide handen nodig: dan geen telefoon of beker. */
export const heeftHandenVol = (r: Rolstoel) => r.duwt > 0 || (r.zit > 0 && r.rijdt > 0);

/** Zitten met de voeten op de steun; bij elke duw gaat de borst even mee naar voren. */
export function zetRolstoel(p: Pose, r: Rolstoel, tijd: number, eigen: number, schaal: number) {
  if (r.duwt > 0) {
    p[POSE.rugBuig]! -= 0.07 * vloeiend(r.duwt);
    p[POSE.hoofdKnik]! += 0.05 * vloeiend(r.duwt);
  }
  if (r.zit === 0) return;
  const maat = maatVan(schaal) / schaal;
  zetZitten(p, tijd, eigen, schaal);
  p[POSE.bekkenY]! += STOELMAAT.zitting * maat - 0.46 / schaal;
  p[POSE.bekkenZ] = -0.06 * maat;
  p[POSE.bekkenKantel] = 0.07;
  p[POSE.rugBuig]! += 0.05;
  for (const voet of [POSE.voetL, POSE.voetR]) {
    p[voet + VOET.x] = 0;
    p[voet + VOET.y] = STOELMAAT.voetplaat * maat + ENKEL_Y;
    p[voet + VOET.z] = -0.52 * maat;
    p[voet + VOET.draai] = 0.06;
    p[voet + VOET.kantel] = 0;
  }
  const w = vloeiend(r.rijdt);
  if (w === 0) return;
  const mee = (Math.cos((handhoek(r.slag[0]!) - SLAG.tot) * 2) + Math.cos((handhoek(r.slag[1]!) - SLAG.tot) * 2)) / 2;
  p[POSE.rugBuig]! -= w * (0.18 + 0.07 * mee);
  p[POSE.hoofdKnik]! += w * (0.15 + 0.05 * mee);
  for (const [kant, arm] of [POSE.armL, POSE.armR].entries()) {
    const dicht = 0.95 - 0.55 * lift(r.slag[kant]!);
    p[arm + ARM.vingers] = meng(p[arm + ARM.vingers]!, dicht, w);
    p[arm + ARM.pols] = meng(p[arm + ARM.pols]!, 0, w);
  }
}

/** Zet de stoel en de wielen neer en legt de handen aan de hoepels. `vrij` is hoeveel elke hand te doen heeft. */
export function legRolstoel(p: Pose, r: Rolstoel, schaal: number, vrij: { links: number; rechts: number }) {
  if (r.duwt > 0) {
    const { x, y, z } = STOELMAAT.handvat;
    const w = vloeiend(r.duwt);
    for (const kant of [-1, 1]) reikMetHand(p, kant < 0, (kant * x) / schaal, (y + 0.02) / schaal, (z + 0.05 - DUWT_OP_M) / schaal, w);
  }
  if (r.zit === 0) return;
  const maat = maatVan(schaal) / schaal;
  zetVoorwerp(BOT.stoel, 0, 0, 0, 0, 0, maat);
  for (const [i, bot] of [BOT.koffer, BOT.stok].entries()) {
    const kant = i === 0 ? -1 : 1;
    zetVoorwerp(bot, kant * STOELMAAT.spoor * maat, STOELMAAT.wiel * maat, 0, -r.wiel[i]!, 0, maat);
    const w = vloeiend(r.rijdt) * (i === 0 ? vrij.links : vrij.rechts);
    if (w <= 0) continue;
    const [hoek, los] = [handhoek(r.slag[i]!), LOS_M * lift(r.slag[i]!)];
    const ver = (STOELMAAT.hoepel + los) * maat + GREEP_M;
    const x = (STOELMAAT.hoepelspoor + los) * maat;
    reikMetHand(p, i === 0, kant * x, STOELMAAT.wiel * maat + Math.cos(hoek) * ver, -Math.sin(hoek) * ver, w, NAAR_BUITEN);
  }
}
