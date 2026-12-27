import { klem, vloeiend } from '@/lib/rekenen/getal';
import type { Plaats, Stand } from '../../../wereld/typen';
import { BOT, BOVENARM, ONDERARM } from '../../vorm/skelet';
import type { V3 } from '../../vorm/veld';
import { B, BOTMAAT, maat } from '../gewrichten';
import { brengHand } from '../hand/inchecken';
import type { Greep } from '../hand/vasthouden';
import { zetVingers, type Vingers } from '../hand/vingers';
import { POSE, type Pose } from '../pose';
import { naarWereld, vanuitLijf } from '../werk';

/** Zo lang duurt het om de arm uit te steken. */
const STREKT_S = 0.75;
/** Van de pols tot de top van de wijsvinger, en zo ver blijft die van een scherm vandaan. */
const [VINGER_M, VRIJ_M] = [0.17, 0.05];
/** Bijna gestrekt: een beetje gebogen staat vriendelijker. */
const BEREIK_M = (BOVENARM + ONDERARM) * 0.93;
/** Verder naar links dan dit wijst iemand met links, in de maat van het lijf. */
const LINKS_M = -0.2;
/** De hand gaat dicht en de wijsvinger blijft recht. */
const VUIST: Vingers = { knokkels: 1.35, toppen: 1.2, duim: 0.75 };
const POLS: Greep = { huid: 0, diep: 0, langs: 0, duim: 0 };

const lokaal = new Float32Array(3);
const pols = new Float64Array(3);
type Richting = [number, number, number];
const stand: { vingers: Richting; palm: Richting } = { vingers: [0, 0, -1], palm: [0, -1, 0] };

/** Zet de vingers langs een richting in de wereld, met de palm omlaag en iets naar binnen. */
function richtHand(dx: number, dy: number, dz: number, hoek: number, kant: 1 | -1) {
  const [ch, sh] = [Math.cos(hoek), Math.sin(hoek)];
  const { vingers: v, palm: p } = stand;
  v[0] = kant * (ch * dx + sh * dz);
  v[1] = dy;
  v[2] = -sh * dx + ch * dz;
  const binnen: V3 = NAAR_BINNEN;
  const langs = v[0] * binnen[0] + v[1] * binnen[1] + v[2] * binnen[2];
  for (let k = 0; k < 3; k++) p[k] = binnen[k]! - v[k]! * langs;
  const l = Math.hypot(p[0], p[1], p[2]) || 1;
  for (let k = 0; k < 3; k++) p[k]! /= l;
}
const NAAR_BINNEN: V3 = [-0.55, -0.83, 0.05];

/** Iemand wijst iets aan: op een scherm vlakbij, of een kant op. */
export function maakWijzer() {
  const doel = { x: 0, y: 0, z: 0 };
  /** Hetzelfde doel vanuit het lijf, zodat het in een rijdende trein klopt. */
  const erheen = new Float32Array(3);
  let [uit, links, opzij] = [0, false, 0];
  return {
    volg(h: Stand & { wijst?: Plaats }, sec: number, schaal: number, meteen: boolean) {
      const { wijst } = h;
      if (wijst) {
        // Naar iets anders wijzen gaat vloeiend, tenzij de arm nog omlaag hangt.
        const deel = uit === 0 ? 1 : 1 - Math.exp(-sec * 8);
        vanuitLijf(h, wijst, schaal, lokaal);
        for (let k = 0; k < 3; k++) erheen[k]! += (lokaal[k]! - erheen[k]!) * deel;
        const ver = Math.hypot(erheen[0]!, erheen[2]!) || 1;
        if (uit === 0) links = erheen[0]! / Math.max(1, ver) < LINKS_M;
        opzij = Math.atan2(erheen[0]!, -erheen[2]!);
      }
      naarWereld(h, erheen, schaal, doel);
      uit = meteen ? Number(wijst !== undefined) : klem(uit + (wijst ? sec : -sec) / STREKT_S);
    },
    /** Voordat het skelet staat: de schouders draaien iets met de arm mee. */
    draai(p: Pose) {
      if (uit > 0) p[POSE.rugDraai]! -= vloeiend(uit) * klem(opzij * 0.3, -0.35, 0.35);
    },
    /** Pas nadat het skelet staat. */
    zet(p: Pose, hoek: number, vrij: number) {
      const w = vloeiend(uit) * vrij;
      if (w <= 0) return;
      const s = ((links ? BOT.schouderL : BOT.schouderR) + 1) * BOTMAAT;
      const [dx, dy, dz] = [doel.x - B[s + 3]!, doel.y - B[s + 7]!, doel.z - B[s + 11]!];
      const ver = Math.hypot(dx, dy, dz) || 1;
      const reikt = klem(ver - (VINGER_M + VRIJ_M) * maat, 0.2 * maat, BEREIK_M * maat);
      pols[0] = B[s + 3]! + (dx / ver) * reikt;
      pols[1] = B[s + 7]! + (dy / ver) * reikt;
      pols[2] = B[s + 11]! + (dz / ver) * reikt;
      richtHand(dx / ver, dy / ver, dz / ver, hoek, links ? -1 : 1);
      zetVingers(p, links, VUIST, w);
      brengHand(p, links, w, hoek, stand, POLS, 0, pols);
    },
    /** Strekt de wijsvinger uit de dichte hand: van 1 tot 2 is wijzen. Vanaf `vanaf` staan de vingers van links en dan rechts. */
    strek(getallen: Float32Array, vanaf: number) {
      if (uit > 0) getallen[vanaf + (links ? 0 : 4)] = 1 + vloeiend(uit);
    },
  };
}
