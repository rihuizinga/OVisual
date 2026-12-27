import { klem, vloeiend } from '../../../../rekenen/getal';
import { maakGemengdToeval } from '../../../../rekenen/toeval';
import type { Plaats, Stand } from '../../../wereld/typen';
import type { Personagehouding } from '../hand/drager';
import { maakBlik } from '../wijzen/wegwijzer';

/** Een stoel achter een balie: `x`, `y`, `z` en `hoek` van wie er zit, met `y` op de vloer. */
export interface Balieplek extends Stand {
  /** Hoogte van het tafelblad boven de vloer, in meters. */
  blad?: number;
  /** Van het midden van de stoel tot het midden van het toetsenbord, in meters. */
  toetsen?: number;
}

/** Wat er bij de balie gebeurt. */
export interface Baliebezoek {
  /** Wie er voor de balie staat; leeg als er niemand is. */
  bezoek?: Plaats | null;
  /** Is de medewerker zelf aan het woord? */
  praat?: boolean;
  /** Hier wijst de medewerker naar, zoals een plek op het scherm; de blik gaat heen en weer met het bezoek. */
  wijst?: Plaats | null;
}

/** Het bezoek zit hooguit zo ver opzij, in radialen: verder draait iemand op een stoel zijn hoofd niet. */
const OPZIJ_MAX = 1.1;
/** Zo lang duurt opkijken, en zo lang na het opkijken knikt iemand. */
const [OPKIJKEN_S, KNIK_VAN_S, KNIK_S] = [0.45, 0.35, 0.7];
/** Zo hoog boven het blad liggen de vingertoppen, en zo ver gaan ze op en neer. */
const [TOETS_M, OP_M] = [0.022, 0.012];

/** Eén hand op het toetsenbord: welke toets, en wanneer de volgende komt. */
const maakTypehand = (kant: -1 | 1) => ({ kant, opzij: kant * 0.085, diep: 0, tot: 0, drukt: false });

/**
 * Iemand die achter een balie zit te typen. Komt er bezoek, dan kijkt die op, knikt een keer en laat de handen op het blad rusten.
 * Roep `volg` elk beeld aan en geef wat eruit komt aan `zet`. Zonder stoel of blad erbij: die staan er al.
 */
export function maakBaliewerk(plek: Balieplek, zaad: number) {
  const { blad = 0.74, toetsen = 0.44 } = plek;
  const toeval = maakGemengdToeval(zaad);
  const handen = [maakTypehand(-1), maakTypehand(1)] as const;
  const punten: [Plaats, Plaats] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];
  const balie = { op: 0, knik: 0 };
  const houding: Personagehouding = {
    x: plek.x, y: plek.y, z: plek.z, hoek: plek.hoek, snelheid: 0, gebaar: 'zitten', zit: true, handen: punten, balie, blik: 0,
  };
  const blik = maakBlik(plek);
  let [tijd, sinds, pauze] = [0, 0, 1 + 3 * toeval()];

  /** De volgende toets, of even niets: mensen typen in vlagen. */
  function typ(hand: (typeof handen)[number]) {
    if (tijd < hand.tot) return;
    hand.drukt = !hand.drukt && tijd < pauze;
    if (hand.drukt) {
      hand.opzij = hand.kant * (0.085 + 0.045 * (toeval() * 2 - 1));
      hand.diep = 0.019 * Math.floor(toeval() * 3 - 1);
    }
    hand.tot = tijd + (hand.drukt ? 0.07 : 0.07 + 0.22 * toeval() ** 2);
  }

  function zetHand(i: 0 | 1, op: number, praat: boolean) {
    const hand = handen[i];
    const rust = vloeiend(op);
    // In gesprek liggen de handen dichter bij elkaar op het blad; wie praat, tilt ze om de beurt een stukje op.
    const tilt = praat ? 0.045 * Math.max(0, Math.sin(tijd * 1.9 + i * 2.6)) ** 2 : 0;
    const opzij = hand.opzij * (1 - rust) + hand.kant * 0.075 * rust;
    const voor = toetsen + hand.diep * (1 - rust) - 0.05 * rust;
    const hoog = TOETS_M + (hand.drukt ? 0 : OP_M) * (1 - rust) + tilt * rust;
    punten[i].x = plek.x + Math.cos(plek.hoek) * opzij + Math.sin(plek.hoek) * voor;
    punten[i].y = plek.y + blad + hoog;
    punten[i].z = plek.z + Math.sin(plek.hoek) * opzij - Math.cos(plek.hoek) * voor;
  }

  return {
    volg(sec: number, { bezoek = null, praat = false, wijst = null }: Baliebezoek = {}): Personagehouding {
      tijd += sec;
      sinds = bezoek ? sinds + sec : 0;
      if (tijd > pauze + 0.8) pauze = tijd + 1.5 + 4 * toeval();
      balie.op = klem(balie.op + (bezoek ? sec : -sec) / OPKIJKEN_S);
      const knik = klem((sinds - KNIK_VAN_S) / KNIK_S);
      balie.knik = Math.sin(Math.PI * knik) ** 2;
      if (balie.op === 0) for (const hand of handen) typ(hand);
      zetHand(0, balie.op, praat);
      zetHand(1, balie.op, praat);
      blik.volg(sec, bezoek, wijst);
      houding.blik = klem(blik.hoek, -OPZIJ_MAX, OPZIJ_MAX);
      houding.wijst = wijst ?? undefined;
      houding.gezicht = bezoek && sinds > 0.2 && sinds < 2.5 ? 'blij' : 'neutraal';
      houding.gebaar = bezoek && praat ? 'praten' : 'zitten';
      return houding;
    },
  };
}
