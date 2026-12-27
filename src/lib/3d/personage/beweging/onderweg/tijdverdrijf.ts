import { klem, vloeiend } from '@/lib/rekenen/getal';
import type { Stand } from '../../../wereld/typen';
import { BOEKGREEP, BOEKVINGERS } from '../../kleding/boek';
import { glij, type V3 } from '../../vorm/veld';
import { reikMetHand } from '../botten';
import { brengHand, type Handstand } from '../hand/inchecken';
import type { Greep } from '../hand/vasthouden';
import { zetVingers } from '../hand/vingers';
import { naar, POSE, zetArm, type Pose } from '../pose';
import { golf } from '../standen';
import { naarWereld } from '../werk';

/** Wat iemand op zijn stoel doet; `raam` is de kant waar het raam zit: links (-1) of rechts (1). */
export interface Tijdverdrijf {
  wat: 'lezen' | 'raam' | 'dommelen';
  raam?: -1 | 1;
}

/** Van de zitting naar het midden van het boek, omhoog en naar voren, en hoe schuin het naar de lezer kijkt. */
const [BOEK_OP, BOEK_VOOR, SCHUIN] = [0.33, 0.35, 0.86];
/** Aan een tafel houdt iemand het boek zoveel hoger. */
const BOVEN_TAFEL = 0.1;
/** Zo vaak slaat iemand een bladzijde om, en zo lang duurt dat. */
const [BLAD_S, OMSLAAN_S] = [17, 1.3];

/** Het boek in het lijf: omhoog langs de bladzijde, en recht de bladzijde uit. */
const OMHOOG = [0, Math.sin(SCHUIN), -Math.cos(SCHUIN)] as const;
const UIT = [0, Math.cos(SCHUIN), Math.sin(SCHUIN)] as const;
const HAND: Handstand = {
  vingers: [-BOEKVINGERS.binnen, BOEKVINGERS.omhoog * OMHOOG[1], BOEKVINGERS.omhoog * OMHOOG[2]],
  palm: [0, UIT[1], UIT[2]],
};
const GREEP: Greep = { huid: BOEKGREEP.huid, diep: 0, langs: BOEKGREEP.langs, duim: 0 };
/** Vingers plat achter de kaft, de duim om de rand. */
const OM_BOEK = { knokkels: 0.08, toppen: 0.12, duim: 0.75 };

/** Hoe ver iemand is met omslaan, van 0 tot 1; 0 als dat nu niet gebeurt. */
const slaatOm = (tijd: number, eigen: number) => klem((((tijd + eigen * 53) % BLAD_S) - 3) / OMSLAAN_S) % 1;

/** De ogen gaan regel voor regel langs, het hoofd een klein beetje mee. */
export function leesHouding(p: Pose, w: number, tijd: number, eigen: number) {
  const regel = ((tijd * 0.42 + eigen * 5) % 1) * 2 - 1;
  naar(p, POSE.hoofdKnik, -0.44, w);
  naar(p, POSE.hoofdDraai, -0.035 * regel, w);
  naar(p, POSE.rugBuig, -0.12, w);
}

const [lokaal, wereld, plek] = [new Float32Array(3), { x: 0, y: 0, z: 0 }, new Float64Array(3)];

/** Beide handen aan het boek; links slaat af en toe een bladzijde om. Pas nadat het skelet staat. */
export function houdBoek(
  p: Pose, h: Stand, schaal: number, zitting: number, w: number, tijd: number, eigen: number, tafel: number,
) {
  const om = Math.sin(Math.PI * slaatOm(tijd, eigen)) ** 2;
  for (const kant of [-1, 1] as const) {
    const beweegt = kant < 0 ? om : 0;
    const [x, y] = [kant * BOEKGREEP.opzij + beweegt * 0.12, BOEKGREEP.omhoog + beweegt * 0.03];
    const naarLezer = beweegt * 0.075;
    lokaal[0] = x;
    lokaal[1] = zitting / schaal + BOEK_OP + tafel * BOVEN_TAFEL + y * OMHOOG[1] + naarLezer * UIT[1];
    lokaal[2] = -BOEK_VOOR + y * OMHOOG[2] + naarLezer * UIT[2];
    naarWereld(h, lokaal, schaal, wereld);
    [plek[0], plek[1], plek[2]] = [wereld.x, wereld.y, wereld.z];
    zetVingers(p, kant < 0, OM_BOEK, w);
    brengHand(p, kant < 0, w, h.hoek, HAND, GREEP, GREEP.huid, plek);
  }
}

/** Kijkt naar buiten: het hoofd volgt iets wat voorbijkomt, springt terug en volgt het volgende. */
export function raamHouding(p: Pose, w: number, tijd: number, eigen: number, kant: -1 | 1) {
  const t = (tijd / 2.6 + eigen * 7) % 1;
  const volgt = glij(0, 0.88, t) * glij(1, 0.88, t) - 0.4;
  naar(p, POSE.hoofdDraai, -kant * (0.88 + 0.1 * volgt), w);
  p[POSE.rugDraai]! -= w * kant * 0.2;
  p[POSE.rugRol]! -= w * kant * 0.07;
  naar(p, POSE.hoofdKnik, 0.02 + 0.03 * golf(tijd, 3.1, eigen), w);
  // De arm bij het raam ligt op de leuning, de andere op schoot.
  const [leunt, schoot] = kant < 0 ? [POSE.armL, POSE.armR] : [POSE.armR, POSE.armL];
  zetArm(p, leunt, w, 0.12, 0.1, 0.02, 1.32, 0.9, -0.1, 0.35);
  zetArm(p, schoot, w, 0.3, -0.08, 0.62, 0.95, 0.6, -0.1, 0.4);
}

/** De armleuning van een treinstoel: zo ver opzij, zo hoog, en waar de pols ligt: voor en boven de leuning, in de maat van het lijf. */
const LEUNING = { opzij: 0.235, hoog: 0.65, voor: 0.15, pols: 0.035 };
const NAAR_ACHTER: V3 = [0.25, -0.2, 1];

/** De arm bij het raam ligt op de leuning. Pas nadat het skelet staat. */
export function legOpLeuning(p: Pose, schaal: number, w: number, kant: -1 | 1) {
  const { opzij, hoog, voor, pols } = LEUNING;
  reikMetHand(p, kant < 0, (kant * opzij) / schaal, hoog / schaal + pols, -voor, w, NAAR_ACHTER);
}

/** Zo lang duurt het wegzakken, en daarna schrikt iemand even op. */
const DUT_S = 15;
const [ZAKT_TOT, SCHRIKT] = [0.8, 0.86];

/** Hoe diep iemand slaapt, van 0 tot 1: langzaam weg, en dan met een schokje overeind. */
export function slaapt(tijd: number, eigen: number): number {
  const om = DUT_S * (0.8 + 0.5 * eigen);
  const t = ((tijd + eigen * 71) % om) / om;
  return glij(0.02, ZAKT_TOT, t) * (1 - glij(SCHRIKT, SCHRIKT + 0.45 / om, t));
}

/** Onderuit, met een hoofd dat langzaam zakt. */
export function dommelHouding(p: Pose, w: number, tijd: number, eigen: number, kant: -1 | 1) {
  const diep = vloeiend(slaapt(tijd, eigen));
  const adem = Math.sin(tijd * 1.25 + eigen * 6);
  naar(p, POSE.rugBuig, 0.02 - 0.1 * diep + 0.012 * adem, w);
  p[POSE.rugRol]! -= w * kant * 0.07 * diep;
  naar(p, POSE.hoofdKnik, 0.04 - 0.72 * diep + 0.015 * adem, w);
  naar(p, POSE.hoofdRol, -kant * 0.22 * diep, w);
  naar(p, POSE.hoofdDraai, -kant * 0.12 * diep, w);
  p[POSE.schouders]! += w * (0.005 * adem - 0.012 * diep);
  zetArm(p, POSE.armL, w, 0.26, -0.1, 0.62, 0.86, 0.6, -0.1, 0.5);
  zetArm(p, POSE.armR, w, 0.3, -0.1, 0.62, 0.92, 0.6, -0.1, 0.5);
}
