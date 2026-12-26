import { klem, vloeiend } from '@/lib/rekenen/getal';
import { rendeel, staandeel, standplek } from './gang';

/** Zo ver mag een voet van zijn gewone plek afwijken; daarna schuift hij mee. */
const HOOGUIT = 0.3;
/** Wie wegsprint zet zijn voet sneller weer neer; anders zakt het lijf door om erbij te kunnen. */
const HOOGUIT_RENT = 0.1;
/** Zo snel past iemand pas en houding aan als hij harder gaat, of juist inhoudt. */
const [HARDER, ZACHTER] = [18, 9];

/** Houdt voeten op hun plek op een vlakke vloer, ook terwijl de pas langer of korter wordt. */
export const maakAnker = () => ({
  plek: new Float32Array(2),
  stond: [false, false],
  van: new Float32Array(2),
  schuif: new Float32Array(2),
  fase: 0,
  /** Er kwam dit beeld een voet neer. */
  landt: false,
});
export type Anker = ReturnType<typeof maakAnker>;

/** De snelheid waar pas en houding bij horen. Volgt de echte, maar klapt niet in één beeld om. */
export const volgTempo = (tempo: number, echt: number, sec: number) =>
  tempo + (echt - tempo) * (1 - Math.exp(-sec * (echt > tempo ? HARDER : ZACHTER)));

/**
 * `stap` is hoe ver het lijf sinds het vorige beeld vooruitging, in de maat van het lijf.
 * Met `los` vergeet hij waar de voeten stonden, zoals op een trap of na stilstaan.
 */
export function volgAnker(a: Anker, fase: number, tempo: number, pas: number, stap: number, los = false) {
  // Een sprong in de pas, zoals bij het beginnen, is geen stap.
  const verder = (fase - a.fase + 1) % 1;
  a.landt = verder < 0.25 && Math.floor(fase * 2) !== Math.floor(a.fase * 2);
  a.fase = fase;
  if (los) {
    a.schuif.fill(0);
    a.stond.fill(false);
    return;
  }
  const grond = staandeel(tempo);
  const uit = HOOGUIT + (HOOGUIT_RENT - HOOGUIT) * rendeel(tempo);
  for (let kant = 0; kant < 2; kant++) {
    const eigen = (fase + kant * 0.5) % 1;
    const staat = eigen < grond;
    const plek = standplek(eigen / grond, pas * grond, rendeel(tempo));
    if (staat && a.stond[kant]) a.schuif[kant] = klem(a.schuif[kant]! + stap - (plek - a.plek[kant]!), -uit, uit);
    else if (!staat) {
      if (a.stond[kant]) a.van[kant] = a.schuif[kant]!;
      a.schuif[kant] = a.van[kant]! * (1 - vloeiend((eigen - grond) / (1 - grond)));
    }
    a.plek[kant] = plek;
    a.stond[kant] = staat;
  }
}
