import { klem, vloeiend } from '@/lib/rekenen/getal';
import type { Stand } from '../../../wereld/typen';
import { ARMHOEK, BOT } from '../../vorm/skelet';
import type { V3 } from '../../vorm/veld';
import { plek, reikNaarPlek, zetVingerbotten } from '../botten';
import { B, BOTMAAT, draaiNaar, maat } from '../gewrichten';
import { POSE, type Pose } from '../pose';
import { vanuitLijf } from '../werk';
import { draagtLinks } from './dragen';
import type { Drager, Personagehouding } from './drager';
import type { Greep } from './vasthouden';
import { zetVingers } from './vingers';

type Wens = Stand & Pick<Personagehouding, 'snelheid' | 'lezer' | 'scan'>;

/** Zo snel gaat de arm uit en weer terug, in seconden. */
const ARM_S = 0.36;
/** Hoeveel seconden van tevoren iemand die doorloopt zijn telefoon al uitsteekt, en hoe ver de lezer hooguit is. */
const [VOORAF_S, BEREIK_M] = [0.5, 0.75];
/** Voorbij de lezer gaat de arm weer omlaag. */
const VOORBIJ_M = 0.12;
/** Midden van de telefoon in de hand, vanaf de pols: van de palm af en langs de vingers. */
export const TELEFOON: Greep = { huid: 0.031, diep: 0, langs: 0.1, duim: 0 };
/** Zo ver blijft een ding van het glas van een scanner. Bij papier zitten de vingers eronder en is meer ruimte nodig. */
const [VRIJ_M, VRIJ_PAPIER_M] = [0.02, 0.055];
/** Waar de schouder zit; en verder dan dit reiken naar een scanner kan alleen met een gebogen rug. */
const [SCHOUDER, GEMAKKELIJK] = [[0.17, 1.4], 0.45] as const;
/** Zo lang blijft de telefoon er hooguit; daarna gaat de arm vanzelf omlaag. */
const HOUDT_S = 0.7;
/** Verder dan dit strekt niemand zijn arm. */
const REIKT_M = 0.6;
/** De kant waar de elleboog heen wijst. */
const ELLEBOOG: V3 = [0.55, -0.85, 0.3];

export interface Handstand {
  vingers: V3;
  palm: V3;
}
/** De hand boven de lezer, in het lijf: vingers naar voren en iets naar binnen, met de palm omlaag. */
const PLAT: Handstand = { vingers: [-0.17, -0.17, -0.97], palm: [0, -0.985, 0.173] };
/** De hand voor een glas dat naar je toe kijkt: vingers omhoog, palm ernaartoe. */
const STAAND: Handstand = { vingers: [-0.1, 0.975, -0.2], palm: [0, -0.2, -0.98] };
export const VAST = { knokkels: 0.32, toppen: 0.3, duim: 0.35 };

const doel = new Float32Array(3);
const naarLezer = new Float64Array(3);
const hand = new Float64Array(9);
const [s, c] = [Math.sin(ARMHOEK), Math.cos(ARMHOEK)];

/** Hoe ver iemand moet buigen om bij `doel` te kunnen, in radialen. */
function voorover(): number {
  const ver = Math.hypot(Math.abs(doel[0]!) - SCHOUDER[0], doel[1]! + 0.08 - SCHOUDER[1], doel[2]!);
  return klem((ver - GEMAKKELIJK) * 2.2, 0, 0.6);
}

/** De stand van de hand in de wereld, rij voor rij, voor iemand die naar `hoek` kijkt. */
function zetStand(hoek: number, kant: 1 | -1, { vingers, palm }: Handstand) {
  const [ch, sh] = [Math.cos(hoek), Math.sin(hoek)];
  const wereld = ([x, y, z]: V3, r: number) => (r === 0 ? ch * kant * x - sh * z : r === 1 ? y : sh * kant * x + ch * z);
  for (let r = 0; r < 3; r++) {
    const [v, p] = [wereld(vingers, r), wereld(palm, r)];
    const [r1, r2] = [(r + 1) % 3, (r + 2) % 3];
    const duim = kant * (wereld(vingers, r1) * wereld(palm, r2) - wereld(vingers, r2) * wereld(palm, r1));
    hand[r * 3] = kant * (v * s - p * c);
    hand[r * 3 + 1] = -v * c - p * s;
    hand[r * 3 + 2] = -duim;
  }
}

/** Brengt wat er in de hand zit met zijn midden naar `wereld`, met de hand in een vaste stand. Pas nadat het skelet staat. */
export function brengHand(
  p: Pose, links: boolean, w: number, hoek: number, stand: Handstand, greep: Greep, dik: number, wereld: ArrayLike<number>,
) {
  const [arm, eerste, kant] = links ? ([POSE.armL, BOT.schouderL, -1] as const) : ([POSE.armR, BOT.schouderR, 1] as const);
  zetStand(hoek, kant, stand);
  const boven = (eerste + 1) * BOTMAAT;
  let ver = 0;
  for (let r = 0; r < 3; r++) {
    // Van het midden van het ding terug naar de pols.
    const langs = hand[r * 3]! * kant * s - hand[r * 3 + 1]! * c;
    const af = -hand[r * 3]! * kant * c - hand[r * 3 + 1]! * s;
    plek[r] = wereld[r]! - (langs * greep.langs + af * dik - hand[r * 3 + 2]! * greep.duim) * maat - B[boven + r * 4 + 3]!;
    ver += plek[r]! ** 2;
  }
  // Is het nog te ver, dan wijst de arm er alvast naar.
  const deel = Math.min(1, (REIKT_M * maat) / Math.sqrt(ver || 1));
  for (let r = 0; r < 3; r++) plek[r] = B[boven + r * 4 + 3]! + plek[r]! * deel;
  reikNaarPlek(p, links, w, ELLEBOOG);
  draaiNaar(eerste + 4, hand, w);
  zetVingerbotten(p, arm, eerste, kant);
}

/** Iemand houdt zijn telefoon voor een lezer, stilstaand of in het voorbijgaan, of wat hij vasthoudt voor een scanner. */
export function maakIncheck() {
  const lezer = { x: 0, y: 0, z: 0 };
  const zelf = {
    /** Hoe ver de arm uit is, van 0 tot 1. */
    uit: 0,
    /** Hoe lang de telefoon er al ligt. */
    ligt: 0,
    /** Hoe ver de lezer al achter iemand ligt, in de maat van het lijf. Zover terug reikt de arm niet mee. */
    achter: 0,
    /** Hoe ver iemand vooroverbuigt om erbij te kunnen, in radialen. */
    buigt: 0,
    links: false,
    /** Wat er voor het glas gaat, en hoe de hand dan staat. */
    greep: TELEFOON,
    stand: PLAT,
    /** Of de telefoon te zien is. */
    toont: () => (zelf.greep === TELEFOON ? zelf.uit : 0),
    /** `vast` is wat iemand in de hand heeft. */
    volg(h: Wens, sec: number, drager: Drager, draagt: number, vast: Greep | null, meteen: boolean) {
      const { schaal } = drager;
      let wil = 0;
      const glas = h.lezer ?? (vast && h.scan);
      if (glas && zelf.uit === 0) {
        zelf.greep = h.lezer ? TELEFOON : vast!;
        zelf.stand = !h.lezer && h.scan?.staand ? STAAND : PLAT;
        zelf.links = h.lezer ? incheckLinks(draagt, drager) : draagtLinks(drager);
      }
      if (glas) {
        [lezer.x, lezer.y, lezer.z] = [glas.x, glas.y, glas.z];
        vanuitLijf(h, glas, schaal, doel);
        const vooruit = -doel[2]!;
        wil = vooruit > -VOORBIJ_M && vooruit < BEREIK_M + (h.snelheid / schaal) * VOORAF_S && Math.abs(doel[0]!) < 1 ? 1 : 0;
      }
      vanuitLijf(h, lezer, schaal, doel);
      zelf.achter = Math.max(0, doel[2]! - VOORBIJ_M);
      if (h.lezer) zelf.buigt = 0;
      else if (wil > 0) zelf.buigt = voorover();
      zelf.ligt = glas ? zelf.ligt + (zelf.uit >= 1 ? sec : 0) : 0;
      if (zelf.ligt > HOUDT_S) wil = 0;
      zelf.uit = meteen ? wil : klem(wil, zelf.uit - sec / ARM_S, zelf.uit + sec / ARM_S);
    },
    /** Pas nadat het skelet staat. */
    zet(p: Pose, hoek: number, vrij: number) {
      const [{ links, greep, stand }, w] = [zelf, vloeiend(zelf.uit) * vrij];
      if (w <= 0) return;
      if (greep === TELEFOON) zetVingers(p, links, VAST, w);
      const dik = greep === TELEFOON ? greep.huid : greep.huid + (2 * greep.diep + (greep.duim > 0 ? VRIJ_PAPIER_M : VRIJ_M)) / maat;
      const mee = zelf.achter * maat;
      naarLezer[0] = lezer.x + Math.sin(hoek) * mee;
      naarLezer[1] = lezer.y;
      naarLezer[2] = lezer.z - Math.cos(hoek) * mee;
      brengHand(p, links, w, hoek, stand, greep, dik, naarLezer);
    },
  };
  return zelf;
}

/** Wie rechts iets draagt, checkt in met links; is die hand ook bezet, dan gaat de koffie even weg. */
const incheckLinks = (draagt: number, { inHand, koffer, stok }: Drager) => (draagt > 0 || inHand === 'koffie') && !koffer && !stok;
