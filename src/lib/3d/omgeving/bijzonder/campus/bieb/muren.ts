import type { Coordinaat } from '@/services/ov/types';
import { ligtIn } from '../../../../spoor/wereld';
import type { Punt } from '../../../../spoor/spoorpad';
import type { Plaats } from '../../../../wereld/typen';
import { dakhoogte, GRASDAK } from '../maten';
import { campusplek } from './lopen';
import { afstand, deelVan, gatBoven, HAL_Y, HALRAND, hoekVan, KEGEL_ONDER, KEGEL_TOP, kegelstraal, plafond, RINGEN, VLUCHTEN,
  WAND_M } from './plan';

const inGat = (nr: number, p: Punt, r: number): boolean => {
  const { straal, hoek } = VLUCHTEN[nr]!;
  const [van] = gatBoven(nr);
  return r > straal[0] && r < straal[1] && deelVan({ ...VLUCHTEN[nr]!, hoek: [van, hoek[1]] }, p) > 0
    && Math.abs(hoekVan(p) - hoek[1]) > 0.5;
};

/** Is hier een muur, vloer of plafond van de bibliotheek? In meters van de campus. */
function dichtBijBieb([x, y, z]: readonly [number, number, number]): boolean {
  const p: Punt = [x, z];
  const [r, wand] = [afstand(p), kegelstraal(y)];
  if (y > KEGEL_ONDER && y < KEGEL_TOP + 1 && r < wand + 0.1) {
    if (r > wand - WAND_M || y > KEGEL_TOP) return true;
    return RINGEN.some(({ y: vloer, onder, gat }, nr) => y > onder && y < vloer - 0.03 && r > gat && !inGat(nr, p, r));
  }
  if (!ligtIn(p, GRASDAK) || y > dakhoogte(p)) return false;
  if (y > plafond(p) - 0.05 || y < HAL_Y - 0.03) return true;
  return !ligtIn(p, HALRAND);
}

/** Loop je in de bibliotheek? Dan is het droog en klinkt het als een hal. */
export function inBieb(midden: Coordinaat): (ik: Plaats) => boolean {
  const hoek = campusplek(midden);
  if (!hoek) return () => false;
  return ({ x, y, z }) => {
    const p: Punt = [x - hoek[0], z - hoek[1]];
    if (y < HAL_Y - 0.5 || afstand(p) > 60) return false;
    if (y > KEGEL_ONDER) return y < KEGEL_TOP && afstand(p) < kegelstraal(y);
    return y < plafond(p) - 1 && ligtIn(p, HALRAND);
  };
}

/** De muren van de bibliotheek voor de camera, in plaats van het dichte blok dat de kaart kent. */
export function biebMuren(midden: Coordinaat) {
  const hoek = campusplek(midden);
  if (!hoek) return null;
  const [ox, oz] = hoek;
  return {
    omtrek: GRASDAK.map(([x, z]): Punt => [x + ox, z + oz]),
    dicht: (x: number, y: number, z: number) => afstand([x - ox, z - oz]) < 90 && dichtBijBieb([x - ox, y, z - oz]),
  };
}
