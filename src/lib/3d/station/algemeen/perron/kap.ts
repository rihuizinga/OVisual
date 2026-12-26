import * as THREE from 'three';
import { ligtIn } from '../../../spoor/wereld';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import { buis, doos, verf, type Drie, type Verf } from '../../basis/vormen';
import type { Identiteit } from '../../identiteit';
import { isVrij } from '../../onderdelen/perroninrichting';
import { licht } from '../../onderdelen/verven';
import type { Kaartstrook } from './strook';

const STAP_M = 3;
const DIK_M = 0.32;
/** Naar de randen loopt de kap iets op, zodat het regenwater naar het midden stroomt. */
const OPLOOP_M = 0.45;
const VAK_M = 27;
/** Tussen de vaste plekken van banken, borden en klokken in. */
const KOLOM_OP = [3.4, 21.4];
const KOLOM: readonly [number, number] = [0.25, 0.25];

type Doorsnede = readonly { v: number; y: number }[];

/** Rekt een doorsnede langs het perron uit tot één vorm. */
function trek(us: readonly number[], doorsnede: (u: number) => Doorsnede, stijl: Verf) {
  const rijen = us.map(doorsnede);
  const plek: number[] = [];
  const index: number[] = [];
  for (let i = 1; i < us.length; i++) {
    const [a, b] = [rijen[i - 1]!, rijen[i]!];
    a.slice(1).forEach((_, k) => {
      const eerste = plek.length / 3;
      const punt = (rij: Doorsnede, j: number, u: number): Drie => [rij[j]!.v, rij[j]!.y, u];
      plek.push(...punt(a, k, us[i - 1]!), ...punt(a, k + 1, us[i - 1]!), ...punt(b, k + 1, us[i]!), ...punt(b, k, us[i]!));
      index.push(eerste, eerste + 1, eerste + 2, eerste, eerste + 2, eerste + 3);
    });
  }
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plek, 3));
  vorm.setIndex(index);
  vorm.computeVertexNormals();
  return verf(vorm, stijl);
}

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

/** Overkapping van een perron met een rij kolommen. Hoogte en vorm zijn een schatting. */
export function bouwKap(plaats: Bouwplaats, strook: Kaartstrook, { dakkleur, lamp, staal }: Identiteit) {
  const { kap, midden, rand, onderHal, vrijhouden, plafond: y } = strook;
  const wit: Verf = { kleur: dakkleur, ruw: 0.8 };
  const isKap = (u: number) => (kap(u)?.[1] ?? 0) - (kap(u)?.[0] ?? 0) > 1.5;
  const zonderTrap = (u: number) => onderHal(u) && onderHal(u + 1)
    && !vrijhouden.some((vlak) => [0, 0.25, 0.5, 0.75, 1].some((t) => ligtIn([rand(u)[0] * (1 - t) + rand(u)[1] * t, u], vlak)));
  for (const us of stukken(strook, isKap)) legKap(plaats, strook, us, wit, lamp);
  for (const us of stukken(strook, zonderTrap)) legPlafond(plaats, strook, us, wit, lamp);
  const verfje: Verf = { kleur: staal, ruw: 0.45, metaal: 0.2 };
  for (let vak = strook.van; vak < strook.tot; vak += VAK_M) {
    for (const op of KOLOM_OP) {
      const u = vak + op;
      if (u > strook.tot || !strook.overdekt!(u) || !isVrij(strook, midden(u), u, KOLOM)) continue;
      const v = midden(u);
      const top = kap(u) ? y : y + 0.1;
      plaats.lak(buis(0.17, top - strook.y, [v, strook.y, u], verfje, 12), buis(0.26, 0.05, [v, strook.y, u], verfje, 12));
      plaats.hindernis(rechthoek(v - 0.17, u - 0.17, v + 0.17, u + 0.17), strook.y, top);
    }
  }
}
