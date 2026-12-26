import { klem, vloeiend } from '@/lib/rekenen/getal';
import type { Plaats, Stand } from '../../../wereld/typen';
import { ARMHOEK, BOT } from '../../vorm/skelet';
import type { V3 } from '../../vorm/veld';
import { plek, reikNaarPlek, zetVingerbotten } from '../botten';
import { B, BOTMAAT, draaiNaar, maat } from '../gewrichten';
import { POSE, type Pose } from '../pose';
import { vanuitLijf } from '../werk';
import type { Drager } from './drager';
import { zetVingers } from './vingers';

/** Zo snel gaat de arm uit en weer terug, in seconden. */
const ARM_S = 0.36;
/** Hoeveel seconden van tevoren iemand die doorloopt zijn telefoon al uitsteekt, en hoe ver de lezer hooguit is. */
const [VOORAF_S, BEREIK_M] = [0.5, 0.75];
/** Voorbij de lezer gaat de arm weer omlaag. */
const VOORBIJ_M = 0.12;
/** Midden van de telefoon in de hand, vanaf de pols: van de palm af en langs de vingers. */
const TELEFOON = { af: 0.031, langs: 0.1 };
/** Zo lang blijft de telefoon er hooguit; daarna gaat de arm vanzelf omlaag. */
const HOUDT_S = 0.7;
/** Verder dan dit strekt niemand zijn arm. */
const REIKT_M = 0.6;

/** De hand boven de lezer, in het lijf: vingers naar voren en iets naar binnen, met de palm omlaag. */
const VINGERS: V3 = [-0.17, -0.17, -0.97];
const PALM: V3 = [0, -0.985, 0.173];
const VAST = { knokkels: 0.32, toppen: 0.3, duim: 0.35 };

const doel = new Float32Array(3);
const hand = new Float64Array(9);
const [s, c] = [Math.sin(ARMHOEK), Math.cos(ARMHOEK)];

/** De stand van de hand in de wereld, rij voor rij, voor iemand die naar `hoek` kijkt. */
function zetStand(hoek: number, kant: 1 | -1) {
  const [ch, sh] = [Math.cos(hoek), Math.sin(hoek)];
  const wereld = ([x, y, z]: V3, r: number) => (r === 0 ? ch * kant * x - sh * z : r === 1 ? y : sh * kant * x + ch * z);
  for (let r = 0; r < 3; r++) {
    const [v, p] = [wereld(VINGERS, r), wereld(PALM, r)];
    const [r1, r2] = [(r + 1) % 3, (r + 2) % 3];
    const duim = kant * (wereld(VINGERS, r1) * wereld(PALM, r2) - wereld(VINGERS, r2) * wereld(PALM, r1));
    hand[r * 3] = kant * (v * s - p * c);
    hand[r * 3 + 1] = -v * c - p * s;
    hand[r * 3 + 2] = -duim;
  }
}

/** Iemand houdt zijn telefoon voor een lezer, stilstaand of in het voorbijgaan. */
export function maakIncheck() {
  const lezer = { x: 0, y: 0, z: 0 };
  const zelf = {
    /** Hoe ver de arm uit is, van 0 tot 1. */
    uit: 0,
    /** Hoe lang de telefoon er al ligt. */
    ligt: 0,
    /** Hoe ver de lezer al achter iemand ligt, in de maat van het lijf. Zover terug reikt de arm niet mee. */
    achter: 0,
    volg(h: Stand & { snelheid: number; lezer?: Plaats }, sec: number, schaal: number, meteen: boolean) {
      let wil = 0;
      if (h.lezer) {
        Object.assign(lezer, h.lezer);
        vanuitLijf(h, h.lezer, schaal, doel);
        const vooruit = -doel[2]!;
        wil = vooruit > -VOORBIJ_M && vooruit < BEREIK_M + (h.snelheid / schaal) * VOORAF_S && Math.abs(doel[0]!) < 1 ? 1 : 0;
      }
      vanuitLijf(h, lezer, schaal, doel);
      zelf.achter = Math.max(0, doel[2]! - VOORBIJ_M);
      zelf.ligt = h.lezer ? zelf.ligt + (zelf.uit >= 1 ? sec : 0) : 0;
      if (zelf.ligt > HOUDT_S) wil = 0;
      zelf.uit = meteen ? wil : klem(wil, zelf.uit - sec / ARM_S, zelf.uit + sec / ARM_S);
    },
    /** Pas nadat het skelet staat. */
    zet(p: Pose, hoek: number, links: boolean, vrij: number) {
      const w = vloeiend(zelf.uit) * vrij;
      if (w <= 0) return;
      const [arm, eerste, kant] = links ? ([POSE.armL, BOT.schouderL, -1] as const) : ([POSE.armR, BOT.schouderR, 1] as const);
      zetVingers(p, links, VAST, w);
      zetStand(hoek, kant);
      const mee = zelf.achter * maat;
      const wereld = [lezer.x + Math.sin(hoek) * mee, lezer.y, lezer.z - Math.cos(hoek) * mee];
      const boven = (eerste + 1) * BOTMAAT;
      let ver = 0;
      for (let r = 0; r < 3; r++) {
        // Van het midden van de telefoon terug naar de pols.
        const langs = hand[r * 3]! * kant * s - hand[r * 3 + 1]! * c;
        const af = -hand[r * 3]! * kant * c - hand[r * 3 + 1]! * s;
        plek[r] = wereld[r]! - (langs * TELEFOON.langs + af * TELEFOON.af) * maat - B[boven + r * 4 + 3]!;
        ver += plek[r]! ** 2;
      }
      // Is de lezer nog te ver, dan wijst de arm er alvast naar.
      const deel = Math.min(1, (REIKT_M * maat) / Math.sqrt(ver || 1));
      for (let r = 0; r < 3; r++) plek[r] = B[boven + r * 4 + 3]! + plek[r]! * deel;
      reikNaarPlek(p, links, w, [0.55, -0.85, 0.3]);
      draaiNaar(eerste + 4, hand, w);
      zetVingerbotten(p, arm, eerste, kant);
    },
  };
  return zelf;
}

/** Wie rechts iets draagt, checkt in met links; is die hand ook bezet, dan gaat de koffie even weg. */
export const incheckLinks = (draagt: number, { inHand, koffer, stok }: Drager) => (draagt > 0 || inHand === 'koffie') && !koffer && !stok;
