import { vloeiend } from '@/lib/rekenen/getal';
import type { Punt } from '../../../spoor/spoorpad';
import { MOZAIEK_Y } from '../halwand';
import { boog, schuif } from './bocht';
import { BOCHT_Y, DOORGANG_Y, NOORDHAL, NOORDHAL_Y, NOORDPANDEN, WANDEN } from './plan';

/** Zo ver steekt het mozaïek bovenaan verder uit dan onderaan: de wanden worden naar boven breder. Geschat van foto's van de eigenaar. */
const LEUN_M = 0.6;
/** Naast een winkel of een hoek staat de wand recht; over zoveel meter gaat hij schuin staan. */
const OVERGANG_M = 2.4;
/** Zo ver loopt het wit in een grote bocht het plafond in; langs het glas is daar minder ruimte. */
const [BOCHT_M, GLASBOCHT_M] = [2.4, 1.2];
const [MOZAIEKSTAPPEN, BOCHTSTAPPEN] = [3, 5];

/** Eén plek langs een wand. */
export interface Wandpunt {
  voet: Punt;
  /** Kant de hal in, haaks op de wand. */
  uit: Punt;
  /** Van 0 (recht) tot 1 (schuin). */
  leun: number;
  /** Hoe ver de bocht in het plafond reikt. */
  bocht: number;
}
export interface Wanddeel {
  punten: Wandpunt[];
  /** Hier zit een winkel: alleen het wit erboven. */
  winkel: boolean;
}

/** Hoogte van het witte plafond: in de doorgang zakt het naar die van de grote hal, langs het glas niet. */
export const plafondhoogte = ([v, u]: Punt): number =>
  (v > 2 ? NOORDHAL_Y : NOORDHAL_Y - (NOORDHAL_Y - DOORGANG_Y) * vloeiend(Math.min(1, Math.max(0, (u + 51) / 10))));

export const bovenrand = ({ voet, uit, bocht }: Wandpunt): Punt => [voet[0] + uit[0] * bocht, voet[1] + uit[1] * bocht];

const vorm = (punt: Wandpunt) => [...punt.uit, punt.leun, punt.bocht, plafondhoogte(punt.voet), plafondhoogte(bovenrand(punt))];
/** Staat de wand hier net als bij zijn buren, dan is het één recht stuk en hoeft er geen punt tussen. */
const buigt = (punt: Wandpunt, i: number, alle: readonly Wandpunt[]) => {
  const buren = [alle[i - 1], alle[i + 1]];
  return buren.some((buur) => !buur || vorm(buur).some((maat, k) => Math.abs(maat - vorm(punt)[k]!) > 1e-4));
};

type Verloop = (vanBegin: number, totEind: number, voet: Punt) => number;
const op = (meter: number, over = OVERGANG_M) => vloeiend(Math.min(1, Math.max(0, meter / over)));

function maakDeel(lijn: readonly Punt[], leun: Verloop, bocht: Verloop, winkel = false): Wanddeel {
  const buiten = schuif(lijn, () => 1);
  const weg = [0];
  for (let i = 1; i < lijn.length; i++) weg.push(weg[i - 1]! + Math.hypot(lijn[i]![0] - lijn[i - 1]![0], lijn[i]![1] - lijn[i - 1]![1]));
  const lang = weg.at(-1)!;
  return {
    winkel,
    punten: lijn.map((voet, i) => ({
      voet, uit: [buiten[i]![0] - voet[0], buiten[i]![1] - voet[1]],
      leun: leun(weg[i]!, lang - weg[i]!, voet), bocht: bocht(weg[i]!, lang - weg[i]!, voet),
    } satisfies Wandpunt)).filter(buigt),
  };
}

const { west, oost, engte, zuid } = NOORDHAL;
const { starbucks, ah, doner } = NOORDPANDEN;
const vol = () => BOCHT_M;
const recht = () => 0;
/** Bij de grote hal houdt de bocht op: daar gaat de wand recht omhoog naar het gewelf. */
const naarHal = (u: number) => op(zuid - 0.9 - u, 3.2);

/** De wanden aan één stuk: het eiland van de hoek bij de Kiosk rond naar het glas, en de westkant van noord naar zuid. */
export const EILANDWAND: readonly Wanddeel[] = [
  maakDeel(WANDEN.eilandVoor, (_, eind, [, u]) => op(eind) * naarHal(u), (_, __, [, u]) => BOCHT_M * naarHal(u)),
  maakDeel(boog([oost, doner[1]], [oost, doner[0]]), recht, vol, true),
  maakDeel(
    WANDEN.eiland, (begin, eind) => Math.min(op(begin), op(eind)),
    (begin, eind) => (BOCHT_M + (GLASBOCHT_M - BOCHT_M) * op(begin - 9, 6)) * op(eind),
  ),
];
export const WESTWAND: readonly Wanddeel[] = [
  maakDeel(WANDEN.westNoord, (_, eind) => op(eind), vol),
  maakDeel(boog([west, starbucks[0]], [west, starbucks[1]]), recht, vol, true),
  maakDeel(WANDEN.westMidden, recht, vol),
  maakDeel(boog([west, ah[0]], [west, ah[1]]), recht, vol, true),
  maakDeel(
    WANDEN.westZuid, (begin, _, [v, u]) => (v < engte - 0.01 && u > zuid - 2 ? 0 : op(begin) * naarHal(u)),
    (_, __, [v, u]) => (v < engte - 0.01 && u > zuid - 2 ? 0 : BOCHT_M * naarHal(u)),
  ),
];

/** Plek op de wand, `ver` meter naar voren en `y` hoog. */
const plek = ({ voet, uit }: Wandpunt, ver: number, y: number) => [voet[0] + uit[0] * ver, y, voet[1] + uit[1] * ver] as const;

/** Doorsnede van het mozaïek, van onder naar boven. */
export const mozaiekkolom = (punt: Wandpunt) => Array.from({ length: MOZAIEKSTAPPEN + 1 }, (_, i) => {
  const t = i / MOZAIEKSTAPPEN;
  return plek(punt, LEUN_M * punt.leun * t ** 1.5, MOZAIEK_Y * t);
});

/** Doorsnede van het wit erboven: eerst een stuk recht, en dan in een kwart ellips naar het plafond. */
export function witkolom(punt: Wandpunt, winkel: boolean) {
  const { leun, bocht } = punt;
  const top = plafondhoogte(bovenrand(punt));
  const [begin, vooruit] = [Math.min(BOCHT_Y - (BOCHT_Y - MOZAIEK_Y) * leun, top), LEUN_M * leun];
  const kolom = Array.from({ length: BOCHTSTAPPEN + 1 }, (_, i) => {
    const hoek = (i / BOCHTSTAPPEN) * (Math.PI / 2);
    return plek(punt, vooruit + Math.max(0, bocht - vooruit) * (1 - Math.cos(hoek)), begin + (top - begin) * Math.sin(hoek));
  });
  return winkel ? kolom : [plek(punt, vooruit, MOZAIEK_Y), ...kolom];
}

/** Waar de bocht ophoudt en het vlakke plafond begint, langs een hele kant. */
export const plafondrand = (wand: readonly Wanddeel[]): Punt[] =>
  wand.flatMap(({ punten }, i) => punten.slice(i > 0 ? 1 : 0).map(bovenrand));
