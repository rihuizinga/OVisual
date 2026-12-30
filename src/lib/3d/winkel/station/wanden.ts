import { dichteStukken } from '../indeling/stelsel';
import { maakPlaatser } from '../plaatsWinkel';
import type { Stationswinkel } from '../../station/typen';
import type { Hindernis, Plaats } from '../../wereld/typen';

/** Achter de wanden is niets gebouwd. Zo dik telt dat mee, zodat de camera er in een hoek niet doorheen kijkt. */
const DIK_M = 5;
/** De camera let alleen op wat vlakbij begint, dus een lange wand bestaat uit stukken. */
const STUK_M = 3;

export type Pand = Stationswinkel['pand'];
type Blok = readonly [x0: number, x1: number, z0: number, z1: number];

const inStukken = (van: number, tot: number): [number, number][] => {
  const aantal = Math.ceil((tot - van) / STUK_M);
  return Array.from({ length: aantal }, (_, i) => [van + ((tot - van) * i) / aantal, van + ((tot - van) * (i + 1)) / aantal]);
};

/** In de winkel, of in de gang achter de deur in de zijwand. */
export function isBinnen({ plek, breed, diep, hoog, zijdeur }: Pand, wie: Plaats): boolean {
  const { x, y, z } = maakPlaatser(plek).naarBinnen(wie);
  if (y <= -0.5 || y >= hoog) return false;
  const inGang = zijdeur && x >= breed / 2 && x < breed / 2 + zijdeur.lang && -z > zijdeur.van && -z < zijdeur.tot;
  return inGang || (Math.abs(x) < breed / 2 && z < 0 && z > -diep);
}

/** Zo dicht bij de voorkant hoort iets bij de pui, en zo hoog is het geen kast of toonbank meer. */
const [PUI_M, PUI_HOOG_M] = [0.35, 2];

/** Van waar tot waar de voorkant dicht is, zoals met vast glas naast de doorgang. */
function dichtePui({ plek, breed, diep }: Pand, station: readonly Hindernis[]): [number, number][] {
  const op = maakPlaatser(plek);
  return station.flatMap(({ vlak, van, tot }): [number, number][] => {
    if (tot - van < PUI_HOOG_M || van > plek.y + 1 || tot < plek.y + PUI_HOOG_M) return [];
    if (Math.hypot(vlak[0]![0] - plek.x, vlak[0]![1] - plek.z) > breed + diep) return [];
    const punten = vlak.map(([x, z]) => op.naarBinnen({ x, y: plek.y, z }));
    if (punten.some(({ z }) => Math.abs(z) > PUI_M)) return [];
    const [x0, x1] = [Math.min(...punten.map(({ x }) => x)), Math.max(...punten.map(({ x }) => x))];
    return [[Math.max(x0, -breed / 2), Math.min(x1, breed / 2)]];
  }).filter(([x0, x1]) => x1 > x0);
}

/**
 * Alles achter de wanden van een winkel, alleen voor de camera. Ook wat er voor vast glas ligt: dat glas spiegelt, en van
 * buiten gezien hangt er een waas over het beeld.
 */
export function achterDeWanden(pand: Pand, station: readonly Hindernis[] = []): Hindernis[] {
  const { plek, breed, diep, hoog, zijdeur } = pand;
  const half = breed / 2;
  const blokken: Blok[] = [
    ...inStukken(-half, half).map(([x0, x1]): Blok => [x0, x1, -diep - DIK_M, -diep]),
    ...inStukken(-diep - DIK_M, 0).map(([z0, z1]): Blok => [-half - DIK_M, -half, z0, z1]),
    ...dichteStukken(diep + DIK_M, zijdeur).flatMap(([van, tot]) => inStukken(-tot, -van))
      .map(([z0, z1]): Blok => [half, half + DIK_M, z0, z1]),
    ...dichtePui(pand, station).flatMap(([a, b]) => inStukken(a, b)).map(([x0, x1]): Blok => [x0, x1, 0, DIK_M]),
  ];
  const op = maakPlaatser(plek);
  return blokken.map(([x0, x1, z0, z1]) =>
    op.hindernis({ vlak: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], van: 0, tot: hoog + DIK_M }));
}
