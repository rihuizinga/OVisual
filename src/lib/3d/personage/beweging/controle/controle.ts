import { klem, vloeiend } from '@/lib/rekenen/getal';
import type { Plaats, Stand } from '../../../wereld/typen';
import { BOT, SCHOUDER } from '../../vorm/skelet';
import { glij, meng, type V3 } from '../../vorm/veld';
import { B, BOTMAAT, rust } from '../gewrichten';
import { brengHand, TELEFOON, VAST, type Handstand } from '../hand/inchecken';
import type { Greep } from '../hand/vasthouden';
import { zetVingers } from '../hand/vingers';
import { POSE, type Pose } from '../pose';
import { naarWereld, vanuitLijf } from '../werk';
import { draaiTerug, mengStand, stand, toonAan, wijst } from './richting';

/** Wat een conducteur met het apparaat doet: zonder `bij` ligt het klaar voor de buik. */
export interface Scanner {
  /** Midden van de telefoon of pas die wordt gelezen, in de wereld. */
  bij?: Plaats;
  /** Hoe diep het knikje is, van 0 tot 1. */
  knik?: number;
  /** Zo diep buigt iemand hooguit, in radialen; standaard `DIEPST`. */
  diepst?: number;
}

/** Wat een reiziger laat zien. */
export interface Kaart {
  wat: 'telefoon' | 'pas';
  /** Waar het midden ervan komt, in de wereld. */
  bij: Plaats;
  /** Waar de conducteur staat. */
  voor: Plaats;
}

/** Zo lang duurt het pakken en ophouden, het klaarhouden van het apparaat, en het uitsteken daarvan. */
export const [PAKT_S, KLAAR_S, STEEKT_UIT_S] = [1.3, 0.4, 0.65];
/** Tot hier is de hand onderweg naar de zak, en vanaf hier komt hij er weer uit; als deel van het pakken. */
const [BIJ_ZAK, UIT_ZAK] = [0.38, 0.5];
/** Van het midden van het apparaat tot het midden van wat het leest. */
const LEEST_OP_M = 0.18;
/** Binnenzak en de plek voor de buik, bij iemand in rust; een dikke jas komt daar nog voor. */
const ZAK: V3 = [-0.045, 1.25, -0.135];
const KLAAR: V3 = [0.1, 1.13, -0.3];
const IN_ZAK: Handstand = { vingers: [-0.95, 0.12, 0.05], palm: [0, 0, 1] };
const VOOR_BUIK: Handstand = { vingers: [-0.4, 0.12, -0.9], palm: [-0.1, 0.95, 0.25] };
const APPARAAT: Greep = { huid: 0.024, diep: 0, langs: 0.1, duim: 0 };
const PAS: Greep = { huid: 0.0195, diep: 0, langs: 0.118, duim: 0 };
/** Verder dan dit reiken kan alleen met een gebogen rug. */
const GEMAKKELIJK_M = 0.45;
/** Verder voorover verdwijnt het gezicht voor wie zit achter de klep van de pet; het apparaat leest dan van iets verder weg. */
const DIEPST = 0.5;

type Wens = Stand & { scanner?: Scanner; kaart?: Kaart };

const doel = new Float64Array(3);
const borst = new Float64Array(3);
/** Een plek op de borst, zodat de hand meegaat als iemand loopt, zit of buigt. */
function opBorst([x, y, z]: V3, bol: number) {
  const b = BOT.borst * BOTMAAT;
  const [dx, dy, dz] = [x - rust[BOT.borst * 3]!, y - rust[BOT.borst * 3 + 1]!, z - bol - rust[BOT.borst * 3 + 2]!];
  for (let r = 0; r < 3; r++) borst[r] = B[b + r * 4 + 3]! + B[b + r * 4]! * dx + B[b + r * 4 + 1]! * dy + B[b + r * 4 + 2]! * dz;
}

interface Toestand {
  bij: Plaats;
  voor: Plaats;
  wat: Kaart['wat'];
  /** Of iemand zijn telefoon al vast had. */
  inHand: boolean;
  /** Hoe ver het pakken, het klaarhouden en het uitsteken is, van 0 tot 1. */
  pakt: number;
  klaar: number;
  reikt: number;
  buigt: number;
  knikt: number;
}

/** Van de zak naar waar de conducteur erbij kan, met een boogje. */
function zetKaart(p: Pose, { bij, voor, wat, inHand, pakt }: Toestand, hoek: number, vrij: number, bol: number) {
  const op = glij(inHand ? 0 : UIT_ZAK, 1, pakt);
  opBorst(ZAK, bol);
  const boog = Math.sin(op * Math.PI) * 0.05;
  doel[0] = meng(borst[0]!, bij.x, op) + Math.sin(hoek) * boog;
  doel[1] = meng(borst[1]!, bij.y, op) + boog * 0.5;
  doel[2] = meng(borst[2]!, bij.z, op) - Math.cos(hoek) * boog;
  toonAan(bij, voor, hoek);
  mengStand(IN_ZAK, wijst, inHand ? 1 : op);
  const w = vrij * glij(0, inHand ? 0.6 : BIJ_ZAK, pakt);
  const greep = wat === 'pas' ? PAS : TELEFOON;
  zetVingers(p, false, VAST, w);
  brengHand(p, false, w, hoek, stand, greep, greep.huid, doel);
}

/** Van voor de buik naar het kaartje, met de kop van het apparaat er recht naartoe. */
function zetScanner(p: Pose, { bij, klaar, reikt }: Toestand, hoek: number, vrij: number, bol: number) {
  const op = vloeiend(reikt);
  opBorst(KLAAR, bol);
  const s = BOT.schouderR * BOTMAAT;
  const [dx, dy, dz] = [B[s + 3]! - bij.x, B[s + 7]! - bij.y, B[s + 11]! - bij.z];
  const ver = Math.hypot(dx, dy, dz) || 1;
  const af = LEEST_OP_M / ver;
  doel[0] = meng(borst[0]!, bij.x + dx * af, op);
  doel[1] = meng(borst[1]!, bij.y + dy * af, op);
  doel[2] = meng(borst[2]!, bij.z + dz * af, op);
  draaiTerug(wijst.vingers, -dx / ver, -dy / ver, -dz / ver, hoek);
  wijst.palm[0] = wijst.palm[2] = 0;
  wijst.palm[1] = 1;
  mengStand(VOOR_BUIK, wijst, op);
  const w = vrij * vloeiend(klaar);
  zetVingers(p, false, VAST, w);
  brengHand(p, false, w, hoek, stand, APPARAAT, APPARAAT.huid, doel);
}

/** De arm van wie controleert of een kaartje laat zien, altijd rechts. */
export function maakControle() {
  const z: Toestand = {
    bij: { x: 0, y: 0, z: 0 },
    voor: { x: 0, y: 0, z: 0 },
    wat: 'telefoon',
    inHand: false,
    pakt: 0,
    klaar: 0,
    reikt: 0,
    buigt: 0,
    knikt: 0,
  };
  // Vanuit het lijf onthouden: in een rijdende trein schuift een plek in de wereld elk beeld op.
  const [bijLijf, voorLijf] = [new Float32Array(3), new Float32Array(3)];
  return {
    /** Wat er in de hand zit, `leeg` als de hand alleen onderweg is, en `null` als er niets aan de hand is. */
    ding(): Kaart['wat'] | 'scanner' | 'leeg' | null {
      if (z.klaar > 0) return z.klaar > 0.4 ? 'scanner' : 'leeg';
      if (z.pakt === 0) return null;
      return z.inHand || z.pakt > (BIJ_ZAK + UIT_ZAK) / 2 ? z.wat : 'leeg';
    },
    /** `heeftAl` is of iemand al met zijn telefoon in de hand zit. */
    volg(h: Wens, sec: number, schaal: number, heeftAl: boolean, meteen: boolean) {
      const stap = (nu: number, aan: boolean, duur: number) => (meteen ? Number(aan) : klem(nu + (aan ? sec : -sec) / duur));
      const { kaart, scanner } = h;
      const naar = kaart?.bij ?? scanner?.bij;
      if (naar) vanuitLijf(h, naar, schaal, bijLijf);
      if (kaart) {
        vanuitLijf(h, kaart.voor, schaal, voorLijf);
        if (z.pakt === 0) [z.wat, z.inHand] = [kaart.wat, heeftAl && kaart.wat === 'telefoon'];
      }
      naarWereld(h, bijLijf, schaal, z.bij);
      naarWereld(h, voorLijf, schaal, z.voor);
      z.pakt = stap(z.pakt, kaart !== undefined, PAKT_S);
      z.klaar = stap(z.klaar, scanner !== undefined || z.reikt > 0, KLAAR_S);
      z.reikt = stap(z.reikt, scanner?.bij !== undefined, STEEKT_UIT_S);
      z.knikt = scanner?.knik ?? 0;
      if (!scanner?.bij) return;
      const lokaal = bijLijf;
      const ver = Math.hypot(lokaal[0]! - SCHOUDER[0], lokaal[1]! - SCHOUDER[1], lokaal[2]!) - LEEST_OP_M;
      z.buigt = klem(0.12 + (ver - GEMAKKELIJK_M) * 2.2, 0.12, scanner.diepst ?? DIEPST);
    },
    /** Voordat het skelet staat: naar het kaartje toe buigen, ernaar kijken en knikken. */
    buig(p: Pose, zit: number) {
      const op = vloeiend(z.reikt);
      const staat = 1 - zit;
      p[POSE.rugBuig]! -= op * z.buigt * (0.75 + 0.25 * zit);
      p[POSE.bekkenKantel]! -= op * z.buigt * 0.25 * staat;
      p[POSE.bekkenZ]! += op * z.buigt * 0.12 * staat;
      // Het hoofd blijft rechtop als de rug buigt: hij kijkt naar de reiziger, niet naar de vloer.
      p[POSE.hoofdKnik]! += op * (z.buigt * 0.8 - 0.1) - z.knikt * 0.3;
      // Even omlaag kijken bij het pakken, en dan op naar de conducteur.
      p[POSE.hoofdKnik]! += 0.1 * glij(0.6, 1, z.pakt) - 0.22 * glij(0.05, 0.3, z.pakt) * glij(0.85, 0.55, z.pakt);
    },
    /** Pas nadat het skelet staat. `bol` is hoe ver een jas of buik uitsteekt. */
    zet(p: Pose, hoek: number, vrij: number, bol = 0) {
      if (vrij <= 0) return;
      if (z.klaar > 0) zetScanner(p, z, hoek, vrij, bol);
      else if (z.pakt > 0) zetKaart(p, z, hoek, vrij, bol);
    },
  };
}
