import { klem, vloeiend } from '@/lib/rekenen/getal';
import { HEUP } from '../vorm/skelet';
import { rendeel, staandeel, standplek } from './lopen/tempo';

/** Zo ver mag een voet van zijn gewone plek afwijken; daarna schuift hij mee. */
const [HOOGUIT, OPZIJ, GIER] = [0.3, 0.2, 0.6];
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
  /** Hoe ver links en rechts opzij verschoven staan, zoals in een bocht. */
  opzij: new Float32Array(2),
  opzijVan: new Float32Array(2),
  /** Hoe ver elke voet naar links gedraaid staat ten opzichte van het lijf. */
  gier: new Float32Array(2),
  gierVan: new Float32Array(2),
  fase: 0,
  /** Er kwam dit beeld een voet neer. */
  landt: false,
});
export type Anker = ReturnType<typeof maakAnker>;

/** De snelheid waar pas en houding bij horen. Volgt de echte, maar klapt niet in één beeld om. */
export const volgTempo = (tempo: number, echt: number, sec: number) =>
  tempo + (echt - tempo) * (1 - Math.exp(-sec * (echt > tempo ? HARDER : ZACHTER)));

type Plek = { x: number; z: number };
/** Hoeveel meter iemand sinds `van` naar rechts schoof. In een bocht loopt het lijf iets achter op de looprichting. */
export const opzij = (naar: Plek & { hoek: number }, van: Plek) =>
  Math.cos(naar.hoek) * (naar.x - van.x) + Math.sin(naar.hoek) * (naar.z - van.z);

/**
 * `stap` is hoe ver het lijf sinds het vorige beeld vooruitging, in de maat van het lijf; achteruit is onder nul.
 * `draai` en `zij` zijn hoe ver het lijf sindsdien naar rechts draaide en schoof: een voet op de grond doet niet mee.
 * Met `los` vergeet hij waar de voeten stonden, zoals op een trap of na stilstaan.
 */
export function volgAnker(a: Anker, fase: number, tempo: number, pas: number, stap: number, draai = 0, zij = 0, los = false) {
  // Een sprong in de pas, zoals bij het beginnen, is geen stap.
  const terug = stap < 0;
  const verder = ((terug ? a.fase - fase : fase - a.fase) + 1) % 1;
  a.landt = verder < 0.25 && Math.floor(fase * 2) !== Math.floor(a.fase * 2);
  a.fase = fase;
  if (los) {
    a.schuif.fill(0);
    a.opzij.fill(0);
    a.gier.fill(0);
    a.stond.fill(false);
    return;
  }
  const grond = staandeel(tempo);
  const uit = HOOGUIT + (HOOGUIT_RENT - HOOGUIT) * rendeel(tempo);
  for (let kant = 0; kant < 2; kant++) {
    const eigen = (fase + kant * 0.5) % 1;
    const staat = eigen < grond;
    const plek = standplek(eigen / grond, pas * grond, rendeel(tempo));
    if (staat && a.stond[kant]) {
      const heup = (kant === 0 ? -1 : 1) * HEUP[0] + a.opzij[kant]!;
      a.opzij[kant] = klem(a.opzij[kant]! + draai * (plek + a.schuif[kant]!) - zij, -OPZIJ, OPZIJ);
      a.schuif[kant] = klem(a.schuif[kant]! + stap - draai * heup - (plek - a.plek[kant]!), -uit, uit);
      a.gier[kant] = klem(a.gier[kant]! + draai, -GIER, GIER);
    } else if (!staat) {
      if (a.stond[kant]) {
        a.van[kant] = a.schuif[kant]!;
        a.opzijVan[kant] = a.opzij[kant]!;
        a.gierVan[kant] = a.gier[kant]!;
      }
      const over = 1 - vloeiend((terug ? 1 - eigen : eigen - grond) / (1 - grond));
      a.schuif[kant] = a.van[kant]! * over;
      a.opzij[kant] = a.opzijVan[kant]! * over;
      a.gier[kant] = a.gierVan[kant]! * over;
    }
    a.plek[kant] = plek;
    a.stond[kant] = staat;
  }
}
