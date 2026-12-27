import type { Punt } from '../../spoor/spoorpad';
import type { Verf, Vorm } from '../../station/basis/vormen';
import { halfOp, span, type Fijnheid } from './bak';
import { opLijn, type Automaat } from './maten';
import { LAK, VERF } from './verf';

/** Het dak is smaller dan de onderkant van de ruiten. */
const [DAK_SMAL, DAKRAND_M] = [0.8, 0.07];
/** Zo ver ligt het glas voor de lak, zodat ze niet door elkaar flikkeren. */
const VOOR_M = 0.006;

type Drie = readonly [number, number, number];

/** Rekent plekken uit op de opbouw boven de ruitlijn. */
function maakKapvorm(maat: Automaat) {
  const { kap: [begin, dak, dakEind, eind], hoog, lijn, breed } = maat;
  const randY = hoog - DAKRAND_M;
  const omtrek: Punt[] = [
    [begin, opLijn(lijn, begin)], [dak, randY], [(dak + dakEind) / 2, randY + 0.025], [dakEind, randY], [eind, opLijn(lijn, eind)],
  ];
  const onderY = (z: number) => opLijn(lijn, z) - 0.02;
  /** Halve breedte op een hoogte: van de ruitlijn schuin naar binnen tot de dakrand. */
  const half = (z: number, y: number) => {
    const onder = halfOp(maat, z, onderY(z)) - 0.03;
    const t = Math.min(1, Math.max(0, (y - onderY(z)) / (randY - onderY(z))));
    return onder + ((breed / 2) * (maat.dicht ? 0.9 : DAK_SMAL) - onder) * t;
  };
  return { omtrek, half, onderY };
}
type Kapvorm = ReturnType<typeof maakKapvorm>;

/** Dwars over de auto, van links naar rechts; in het midden iets boller. Met `deel` kleiner dan 1 blijft de rand vrij. */
function dwars({ half }: Kapvorm, [z, y]: Punt, bol: { hoog: number; vooruit: number }, fijn: Fijnheid, deel = 1): Drie[] {
  const over = fijn === 2 ? [-1, -0.92, -0.6, 0, 0.6, 0.92, 1] : fijn === 1 ? [-1, -0.7, 0.7, 1] : [-1, 1];
  const breed = half(z, y);
  return over.map((x) => x * deel).map((x) => [x * breed, y + bol.hoog * (1 - x ** 4), z - bol.vooruit * (1 - x ** 2)] as const);
}

/** Voorruit, dak en achterkant als één vel; de ruiten komen er als donker glas op. */
function dakEnRuiten(maat: Automaat, vorm: Kapvorm, fijn: Fijnheid): Vorm[] {
  const { omtrek: [a, b, c, d, e] } = vorm;
  const vlak = { hoog: DAKRAND_M * 0.8, vooruit: 0 };
  const rij = (punt: Punt, vooruit: number, hoog: number) => dwars(vorm, punt, { hoog, vooruit }, fijn);
  const [voor, achter] = [[0.1, 0.05], [-0.05, -0.03]] as const;
  const midden = fijn ? [rij(c!, 0, vlak.hoog)] : [];
  const lagen = [rij(a!, voor[0], 0), rij(b!, voor[1], vlak.hoog), ...midden, rij(d!, achter[1], vlak.hoog), rij(e!, achter[0], 0)];
  const ruit = (onder: Punt, boven: Punt, [laag, hoog]: readonly [number, number], kant: 1 | -1, [van, tot]: readonly [number, number]) => {
    const op = (t: number): Punt => [onder[0] + (boven[0] - onder[0]) * t, onder[1] + (boven[1] - onder[1]) * t];
    const deel = fijn === 0 ? 0.94 : 0.9;
    const rijen = [van, tot].map((t) =>
      dwars(vorm, op(t), { hoog: vlak.hoog * t, vooruit: laag + (hoog - laag) * t }, fijn, deel)
        .map(([x, y, z]): Drie => [x, y + VOOR_M, z - kant * VOOR_M * 2]));
    return span(kant === 1 ? rijen : rijen.toReversed(), VERF.glas);
  };
  const uit = [span(lagen, LAK), ruit(a!, b!, voor, 1, [0.05, 0.95])];
  if (!maat.dicht) uit.push(ruit(e!, d!, achter, -1, [0.22, 0.92]));
  return uit;
}

/** De plekken van `van` tot `tot`, met alle knikken ertussen. */
const plekken = (van: number, tot: number, knikken: readonly number[]) =>
  [van, ...knikken.filter((z) => z > van + 0.01 && z < tot - 0.01), tot].sort((a, b) => a - b);

/** Zijkant van de opbouw: eerst de lak, daarop de ruiten met stijlen ertussen. Alles volgt dezelfde schuine wand. */
function zijkant(maat: Automaat, { omtrek, half, onderY }: Kapvorm, fijn: Fijnheid, kant: 1 | -1): Vorm[] {
  const { kap: [begin, dak, dakEind, eind], stijlen, ruitTot, hoog } = maat;
  const bovenY = (z: number) => Math.max(onderY(z), opLijn(omtrek, z));
  const knikken = [dak, (dak + dakEind) / 2, dakEind, ...(fijn === 2 ? [begin + 0.3, eind - 0.3] : [])];
  const wand = (zs: readonly number[], tussen: (z: number) => readonly [number, number], uit: number, stijl: Verf) => {
    const rijen = zs.map((z) => tussen(z).map((y): Drie => [kant * (half(z, y) + uit), y, z]));
    return span(kant === 1 ? rijen : rijen.toReversed(), stijl);
  };
  const ruit = (z: number) => {
    const onder = onderY(z) + 0.05;
    return [onder, Math.max(onder, Math.min(bovenY(z) - 0.045, hoog - DAKRAND_M - 0.035))] as const;
  };
  const [eerst, laatst] = [begin + 0.2, Math.min(ruitTot, eind - 0.22)];
  const grenzen = fijn === 0 ? [eerst, laatst] : [eerst, ...stijlen, laatst];
  const ramen = grenzen.slice(1).map((tot, i) =>
    wand(plekken(grenzen[i]! + (i ? 0.03 : 0), tot - (tot === laatst ? 0 : 0.03), knikken), ruit, VOOR_M, VERF.glas));
  return [wand(plekken(begin, eind, knikken), (z) => [onderY(z), bovenY(z)], 0, LAK), ...ramen];
}

/** Alles boven de ruitlijn: dak, voorruit, achterruit en zijruiten. */
export function bouwKap(maat: Automaat, fijn: Fijnheid): Vorm[] {
  const vorm = maakKapvorm(maat);
  return [...dakEnRuiten(maat, vorm, fijn), ...zijkant(maat, vorm, fijn, 1), ...zijkant(maat, vorm, fijn, -1)];
}
