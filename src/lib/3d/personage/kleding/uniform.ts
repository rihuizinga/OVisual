import type { Bouwsel } from '../vorm/bouwsel';
import { armkoker } from '../vorm/mantel';
import { weegArm, weegRomp } from '../vorm/skelet';
import { STOF } from '../vorm/stof';
import { meng, type V3, type Veld } from '../vorm/veld';
import { knopen, kraag } from './boven';
import { fluit } from './das';
import { revers, zakken } from './revers';
import { opStof, type Opening } from './snit';

/** Gele bies om elke mouw. */
export const biesOpMouw = (langs: number) => (langs > 0.46 && langs < 0.495 ? STOF.band : STOF.jas);

type Paar = readonly [number, number];
/** Vierkant lapje op de stof, van u0 tot u1 en van boven naar onder, `los` meter erboven. */
function lapje(bouw: Bouwsel, veld: Veld, [u0, u1]: Paar, [boven, onder]: Paar, stof: number, los = 0.0035) {
  const punt = (u: number, v: number) => opStof(veld, meng(u0, u1, u), meng(boven, onder, v), u === 0 || u === 1 ? los - 0.003 : los);
  bouw.lap({ kolommen: 6, rijen: 3, punt, plat: true }, { stof, weeg: weegRomp });
}

/** Geel lapje met het logo op allebei de bovenarmen, leesbaar van opzij. */
function mouwlogo(bouw: Bouwsel) {
  for (const kant of [1, -1]) {
    const punt = (u: number, v: number): V3 => {
      const om = 0.25 - kant * (u - 0.5) * 0.2;
      const rand = u === 0 || u === 1 ? -0.001 : 0.003;
      const [x, y, z] = armkoker(0.085 + v * 0.034, 0.12, () => 0.0665 + rand)(om, 0);
      return [x * kant, y, z];
    };
    bouw.lap({ kolommen: 8, rijen: 2, punt, plat: true }, { stof: STOF.merk, weeg: weegArm, groei: 0.7 });
  }
}

/** Afwerking van de blazer van de service: een duidelijk logo op de borst en op allebei de mouwen. */
export function servicelogo(bouw: Bouwsel, veld: Veld) {
  lapje(bouw, veld, [0.95, 0.862], [1.312, 1.266], STOF.merk, 0.006);
  mouwlogo(bouw);
}

/** Twee gele banden om elke mouw van een politiejas. */
export const politiemouw = (langs: number) => (langs > 0.2 && langs < 0.265 ? STOF.band : STOF.jas);

/** Afwerking van een politiejas: een gele baan rond de borst, met voor en achter het opschrift. */
export function politie(bouw: Bouwsel, veld: Veld) {
  const baan = (u: number, v: number) => opStof(veld, u, meng(1.245, 1.165, v), 0.0035);
  bouw.lap({ kolommen: 40, rijen: 4, punt: baan }, { stof: STOF.band, weeg: weegRomp });
  lapje(bouw, veld, [0.076, -0.076], [1.242, 1.168], STOF.opschrift, 0.011);
  lapje(bouw, veld, [0.6, 0.4], [1.256, 1.158], STOF.opschrift, 0.009);
}

/** Afwerking van de uniformjas: revers, metalen knopen, logo's, een naamplaatje en een fluit aan een koord. */
export function uniform(bouw: Bouwsel, veld: Veld, opening: Opening) {
  revers(bouw, veld, opening, 1.16, 0.05);
  kraag(bouw, STOF.jas, { veld, hoog: 0.03, breed: 0.028, straal: 0.081, punt: 0, gat: 0.085 });
  zakken(bouw, veld, 1.0, 0.91);
  knopen(bouw, veld, [1.13, 1.05], STOF.metaal, 0.0105, 0.014);
  // Van de drager uit gezien loopt `u` naar rechts; andersom staat het logo leesbaar voor wie ervoor staat.
  lapje(bouw, veld, [0.936, 0.876], [1.305, 1.275], STOF.merkje);
  lapje(bouw, veld, [0.118, 0.082], [1.296, 1.28], STOF.wit);
  mouwlogo(bouw);
  fluit(bouw, veld);
}

/** Afwerking van het vest van de reisinformatie: donkere knopen, twee zakjes en een geel naamkaartje. */
export function dienstvest(bouw: Bouwsel, veld: Veld) {
  knopen(bouw, veld, [1.1, 1.03, 0.96], STOF.donker, 0.0085, 0.006);
  zakken(bouw, veld, 1.0, 0.93);
  lapje(bouw, veld, [0.905, 0.838], [1.29, 1.25], STOF.band);
  // Een donker streepje waar de naam staat.
  lapje(bouw, veld, [0.896, 0.85], [1.276, 1.268], STOF.donker, 0.0065);
}
