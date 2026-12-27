import { ligtIn } from '../../../spoor/wereld';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek, reeks } from '../../basis/stelsel';
import { buis, doos, type Verf } from '../../basis/vormen';
import type { Identiteit } from '../../identiteit';
import { isVrij } from '../../onderdelen/perroninrichting';
import { licht } from '../../onderdelen/verven';
import type { Kaartstrook } from './strook';
import { trek, type Doorsnede } from './trek';

const STAP_M = 3;
const DIK_M = 0.32;
/** Naar de randen loopt de kap iets op, zodat het regenwater naar het midden stroomt. */
const OPLOOP_M = 0.45;
const VAK_M = 27;
/** Tussen de vaste plekken van banken, borden en klokken in. */
const KOLOM_OP = [3.4, 21.4];
const KOLOM: readonly [number, number] = [0.25, 0.25];

/** Aaneengesloten stukken van een perron waar iets geldt. */
function stukken({ van, tot }: Kaartstrook, isErbij: (u: number) => boolean): number[][] {
  const uit: number[][] = [];
  let open = false;
  for (let u = van; u <= tot; u += STAP_M) {
    const ruim = isErbij(u);
    if (ruim && open) uit.at(-1)!.push(u);
    else if (ruim) uit.push([u]);
    open = ruim;
  }
  return uit.filter((us) => us.length > 2);
}

/** Kap op de omtrek uit de kaart, met twee lijnen licht. */
function legKap(plaats: Bouwplaats, { kap, plafond: y }: Kaartstrook, us: readonly number[], stijl: Verf, lamp: string) {
  const rond = (u: number, dik: number): Doorsnede => {
    const [a, b] = kap(u)!;
    const m = (a + b) / 2;
    return [{ v: a, y: y + OPLOOP_M + dik }, { v: m - 0.4, y: y + dik }, { v: m + 0.4, y: y + dik }, { v: b, y: y + OPLOOP_M + dik }];
  };
  const om = (u: number): Doorsnede => {
    const onder = rond(u, 0);
    return [...onder, ...rond(u, DIK_M).toReversed(), onder[0]!];
  };
  plaats.lak(trek(us, om, stijl));
  for (const kant of [-1, 1]) {
    const lijn = (u: number): Doorsnede => {
      const [a, b] = kap(u)!;
      const [half, m] = [(b - a) / 2, (a + b) / 2];
      const hoog = y + (OPLOOP_M * (half * 0.5 - 0.4)) / Math.max(0.5, half - 0.4) - 0.03;
      return [{ v: m + kant * half * 0.5 - 0.06, y: hoog }, { v: m + kant * half * 0.5 + 0.06, y: hoog }];
    };
    plaats.lak(trek(us, lijn, licht(lamp, 0.8)));
  }
  for (const u of [us[0]!, us.at(-1)!]) {
    const [a, b] = kap(u)!;
    plaats.lak(doos([b - a, DIK_M + OPLOOP_M, 0.12], [(a + b) / 2, y, u], stijl));
  }
}

/** Licht plafond onder de vloer van de hal, waar geen trap doorheen komt. */
function legPlafond(plaats: Bouwplaats, { rand, plafond: y }: Kaartstrook, us: readonly number[], stijl: Verf, lamp: string) {
  const baan = (deel0: number, deel1: number, hoog: number) => (u: number): Doorsnede => {
    const [a, b] = rand(u);
    return [{ v: a + (b - a) * deel0, y: hoog }, { v: a + (b - a) * deel1, y: hoog }];
  };
  plaats.lak(trek(us, baan(0.06, 0.94, y), stijl));
  for (const deel of [0.27, 0.73]) plaats.lak(trek(us, baan(deel - 0.008, deel + 0.008, y - 0.03), licht(lamp, 0.8)));
}

/** Balk op de kolommen met licht eronder; onder een hoog dak hangen de borden daaraan. */
function legDraagbalk(plaats: Bouwplaats, strook: Kaartstrook, us: readonly number[], stijl: Verf, lamp: string) {
  const { midden, rand, plafond: y, van } = strook;
  const om = (half: number, onder: number, boven: number) => (u: number): Doorsnede => {
    const m = midden(u);
    return [[-half, onder], [half, onder], [half, boven], [-half, boven], [-half, onder]].map(([dv, hoog]) => ({ v: m + dv!, y: hoog! }));
  };
  plaats.lak(trek(us, om(0.16, y, y + 0.28), stijl), trek(us, om(0.07, y - 0.03, y - 0.01), licht(lamp, 0.8)));
  // Dwarsarmen op de vaste plekken van schermen, wegwijzers en spoornummers.
  for (let vak = van + 14; vak < us.at(-1)!; vak += VAK_M) {
    for (const u of [vak, vak + 5, vak + 9]) {
      const breed = Math.min(5.8, rand(u)[1] - rand(u)[0] - 2);
      if (u > us[0]! && u < us.at(-1)! && breed > 1) plaats.lak(doos([breed, 0.14, 0.14], [midden(u), y, u], stijl));
    }
  }
}

/** Waar langs het perron de kolommen van de kap horen te staan. */
export const kolomlijn = ({ van, tot }: Pick<Kaartstrook, 'van' | 'tot'>) =>
  reeks(van, tot, VAK_M).flatMap((vak) => KOLOM_OP.map((op) => vak + op)).filter((u) => u <= tot);

/** Overkapping van een perron met een rij kolommen. Hoogte en vorm zijn een schatting. */
export function bouwKap(plaats: Bouwplaats, strook: Kaartstrook, { dakkleur, lamp, staal }: Identiteit) {
  const { kap, midden, rand, onderHal, vrijhouden, plafond: y, dak } = strook;
  const wit: Verf = { kleur: dakkleur, ruw: 0.8 };
  const isKap = (u: number) => (kap(u)?.[1] ?? 0) - (kap(u)?.[0] ?? 0) > 1.5;
  const zonderTrap = (u: number) => onderHal(u) && onderHal(u + 1)
    && !vrijhouden.some((vlak) => [0, 0.25, 0.5, 0.75, 1].some((t) => ligtIn([rand(u)[0] * (1 - t) + rand(u)[1] * t, u], vlak)));
  for (const us of stukken(strook, isKap)) legKap(plaats, strook, us, wit, lamp);
  for (const us of stukken(strook, zonderTrap)) legPlafond(plaats, strook, us, wit, lamp);
  const verfje: Verf = { kleur: staal, ruw: 0.45, metaal: 0.2 };
  for (const us of stukken(strook, (u) => dak(u) !== null)) legDraagbalk(plaats, strook, us, verfje, lamp);
  for (const u of kolomlijn(strook)) {
    if (!strook.overdekt!(u) || !isVrij(strook, midden(u), u, KOLOM)) continue;
    const v = midden(u);
    const steun = dak(u)?.steun;
    const top = steun ?? (kap(u) ? y : y + 0.1);
    plaats.lak(buis(steun ? 0.24 : 0.17, top - strook.y, [v, strook.y, u], verfje, 12), buis(0.26, 0.05, [v, strook.y, u], verfje, 12));
    plaats.hindernis(rechthoek(v - 0.2, u - 0.2, v + 0.2, u + 0.2), strook.y, top);
  }
}
