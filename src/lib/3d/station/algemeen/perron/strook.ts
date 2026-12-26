import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import type { Perronstrook } from '../../onderdelen/perroninrichting';
import { sneden, snijd, type Snede } from './aanvullen';
import { vakOm, type Halplan } from '../halplan';
import type { Kaartperron, Stationskaart } from '../meetKaart';
import { dakhoogte, isSteun, type Hallendak } from './hallendak';
import type { Kaarttrap } from '../trappen';

/** Vloer van de hal boven het perron: daar hangt alles net onder. */
const DEK_M = 0.5;
const KAP_M = 4.4;
/** Vrije ruimte voor en naast een trap of lift. */
const VOOR_TRAP_M = 3;
const NAAST_TRAP_M = 0.5;
const BIJ_LIFT_M = 2;
const RASTER_M = 0.5;
/** Een kap die zo veel breder is dan het perron, is het dak van een hele hal. */
const PERRONKAP_M = 9;
/** Zo ver van de perronrand ligt het spoor dat erbij hoort. */
const NAAST_SPOOR_M = 5;

export interface Kaartstrook extends Perronstrook {
  /** Kap boven het perron op deze plek, als `[van, tot]` dwars op het spoor; null als de kaart er geen kent. */
  kap: (u: number) => readonly [number, number] | null;
  /** Hoog dak over meer perrons tegelijk; `steun` is de hoogte als dat dak op dit perron rust. */
  dak: (u: number) => { steun: number | null } | null;
  /** Ligt hier de vloer van de hal boven het perron? */
  onderHal: (u: number) => boolean;
}

/** Onthoudt antwoorden per halve meter: de inrichting vraagt dezelfde plek heel vaak. */
function perStuk<T>(zoek: (u: number) => T): (u: number) => T {
  const bekend = new Map<number, T>();
  return (u) => {
    const vak = Math.round(u / RASTER_M);
    if (!bekend.has(vak)) bekend.set(vak, zoek(vak * RASTER_M + 0.01));
    return bekend.get(vak)!;
  };
}

/** De stopplek die op deze hoogte het dichtst bij is, aan de kant van lage v en aan de kant van hoge v. */
function zoekSporen(
  { stopplekken, stelsel }: Stationskaart,
  { sporen }: Kaartperron,
  { rand, midden }: Pick<Perronstrook, 'rand' | 'midden'>,
) {
  const stops = stopplekken.filter(({ nummer }) => sporen.includes(nummer)).map(({ nummer, plek }) => {
    const [v, u] = stelsel.naarLokaal(plek);
    const [a, b] = rand(u);
    const naast = Math.max(a - v, v - b) < NAAST_SPOOR_M;
    return { nummer, u, kant: naast ? Math.sign(v - midden(u)) : 0 };
  });
  return (u: number) => ([-1, 1] as const).map((kant) => stops.filter((stop) => stop.kant === kant)
    .toSorted((a, b) => Math.abs(a.u - u) - Math.abs(b.u - u))[0]?.nummer ?? null) as [string | null, string | null];
}

const isHalveKap = (kap: Snede, [a, b]: readonly [number, number]) =>
  kap.tot - kap.van < b - a + PERRONKAP_M && kap.van < (a + b) / 2 && kap.tot > (a + b) / 2;

/** Maakt van een perron op de kaart een strook met een midden en randen, klaar om in te richten. Null als het daarvoor te klein is. */
export function maakStrook(
  plaats: Bouwplaats,
  kaart: Stationskaart,
  perron: Kaartperron,
  trappen: readonly Kaarttrap[],
  hal: Halplan | null,
  daken: readonly Hallendak[] = [],
): Kaartstrook | null {
  const vlak = perron.vloer.vlak.map(kaart.stelsel.naarLokaal);
  const us = vlak.map(([, u]) => u);
  const [van, tot] = [Math.min(...us), Math.max(...us)];
  const snede = perStuk((u) => snijd([vlak], Math.min(tot - 0.1, Math.max(van + 0.1, u))));
  const rand = (u: number): readonly [number, number] => [snede(u)?.van ?? 0, snede(u)?.tot ?? 0];
  const midden = (u: number) => (rand(u)[0] + rand(u)[1]) / 2;
  const sporenBij = zoekSporen(kaart, perron, { rand, midden });
  const sporen = sporenBij((van + tot) / 2);
  if (tot - van < 30 || sporen.every((spoor) => spoor === null)) return null;

  const y = kaart.perronY;
  const op = trappen.filter(({ punten, loop }) => [0, loop.length - 1].some((i) => {
    const [v, u] = punten[i]!;
    return Math.abs(loop[i]![1] - y) < 0.5 && u > van - 2 && u < tot + 2 && v > rand(u)[0] - 2 && v < rand(u)[1] + 2;
  }));
  const omTrap = ({ punten, breed }: Kaarttrap): Punt[] => {
    const [v0, u0, v1, u1] = vakOm(punten, breed / 2 + NAAST_TRAP_M);
    return rechthoek(v0, u0 - VOOR_TRAP_M, v1, u1 + VOOR_TRAP_M);
  };
  const liften = plaats.liften.map(({ x, z }) => kaart.stelsel.naarLokaal([x, z]))
    .map(([v, u]) => rechthoek(v - BIJ_LIFT_M, u - BIJ_LIFT_M, v + BIJ_LIFT_M, u + BIJ_LIFT_M));
  const kapOp = perStuk((u) => kaart.kappen.flatMap((kap) => sneden(kap, u)).find((kap) => isHalveKap(kap, rand(u))) ?? null);
  const onderHal = (u: number) => hal !== null && u > hal.u[0] && u < hal.u[1] && midden(u) > hal.v[0] && midden(u) < hal.v[1];
  const dak = perStuk((u) => {
    const hoog = u < van || u > tot || onderHal(u) ? null : dakhoogte(daken, midden(u), u);
    return hoog === null ? null : { steun: isSteun(daken, midden(u), u) ? hoog : null };
  });
  const kap = (u: number) => {
    const boven = dak(u) || onderHal(u) || u < van || u > tot ? null : kapOp(u);
    return boven && ([Math.max(boven.van, rand(u)[0] + 0.1), Math.min(boven.tot, rand(u)[1] - 0.1)] as const);
  };
  const uitgang = op.length > 0 ? op.reduce((som, { punten }) => som + punten[0]![1] / op.length, 0) : null;
  return {
    id: perron.id, laag: 'boven', y, van, tot, rand, midden, sporen, sporenBij, uitgang, kap, dak, onderHal,
    vrijhouden: [...op.map(omTrap), ...liften],
    plafond: hal ? Math.min(hal.y - DEK_M, y + KAP_M) : y + KAP_M,
    overdekt: (u) => onderHal(u) || dak(u) !== null || kap(u) !== null,
  };
}
