import type { Coordinaat } from '@/services/ov/types';
import { ligtIn } from '../../../../spoor/wereld';
import type { Punt } from '../../../../spoor/spoorpad';
import type { Plaats } from '../../../../wereld/typen';
import { dakhoogte, GRASDAK, TRAP } from '../maten';
import { campusplek } from './lopen';
import { afstand, deelVan, gatBoven, HAL_Y, HALRAND, hoekVan, KEGEL_ONDER, KEGEL_TOP, kegelstraal, naarPlan, plafond, RINGEN,
  traplijn, VLUCHTEN, WAND_M } from './plan';

const inGat = (nr: number, p: Punt, r: number): boolean => {
  const { straal } = VLUCHTEN[nr]!;
  const [van, tot] = gatBoven(nr);
  const draai = (hoekVan(p) - van + 360) % 360;
  return r > straal[0] && r < straal[1] && draai < tot - van;
};

// De uitsparing in het gras ligt boven het portaal. Ook hier loopt het plafond door.
const LUIFEL = [...traplijn(0.958), traplijn(1)[1], traplijn(1)[0]] as const;
function bijTrap(p: Punt, y: number, r: number) {
  return VLUCHTEN.some((vlucht) => {
    const { straal: [binnen, buiten], hoog: [laag, hoog] } = vlucht;
    if (r < binnen - 0.12 || r > buiten + 0.12 || y < laag - 0.2 || y > hoog + 0.24) return false;
    const t = deelVan(vlucht, p);
    if (t <= 0 || t >= 1) return false;
    const blad = laag + (hoog - laag) * t;
    return y >= blad - 0.2 && y <= blad + 0.29;
  });
}

/** Is hier een muur, vloer of plafond van de bibliotheek? In meters van de campus. */
function dichtBijBieb([x, y, z]: readonly [number, number, number]): boolean {
  const p: Punt = [x, z];
  const [r, wand] = [afstand(p), kegelstraal(y)];
  if (r < 10 && bijTrap(p, y, r)) return true;
  if (y > KEGEL_ONDER - 0.12 && y < KEGEL_TOP + 1 && r < wand + 0.1) {
    if (r > wand - WAND_M || y > KEGEL_TOP) return true;
    return RINGEN.some(({ y: vloer, onder, gat }, nr) => y > onder - 0.12 && y < vloer + 0.08 && r > gat - 0.08 && !inGat(nr, p, r));
  }
  if (y > dakhoogte(p) + 0.1) return false;
  if (ligtIn(p, HALRAND)) {
    if (y > plafond(p) - 0.14 || y < HAL_Y + 0.06) return true;
    const [u, v] = naarPlan(p);
    const langs = v + 0.0825 * (u + 17.9);
    // De galerijen voor de kantoren hangen boven de begaanbare vloer.
    if (u > -17.9 && langs > 26.25 && langs < 27.8 && y > HAL_Y + 2.95 && y < HAL_Y + 3.55) return true;
    return false;
  }
  if (ligtIn(p, LUIFEL)) return y >= HAL_Y + 3.1 || y < HAL_Y;
  return ligtIn(p, GRASDAK);
}

/** Loop je in de bibliotheek? Dan is het droog en klinkt het als een hal. */
export function inBieb(midden: Coordinaat): (ik: Plaats) => boolean {
  const hoek = campusplek(midden);
  if (!hoek) return () => false;
  return ({ x, y, z }) => {
    const p: Punt = [x - hoek[0], z - hoek[1]];
    if (y < HAL_Y - 0.5 || afstand(p) > 60) return false;
    if (y > KEGEL_ONDER && afstand(p) < kegelstraal(y)) return y < KEGEL_TOP;
    return y < plafond(p) - 1 && ligtIn(p, HALRAND);
  };
}

/** De muren van de bibliotheek voor de camera, in plaats van het dichte blok dat de kaart kent. */
export function biebMuren(midden: Coordinaat) {
  const hoek = campusplek(midden);
  if (!hoek) return null;
  const [ox, oz] = hoek;
  const [[ax, az], [bx, bz]] = TRAP.deur;
  const [dx, dz] = [bx - ax, bz - az];
  const lengte = Math.hypot(dx, dz);
  return {
    // De camera mag niet buiten achter de sluitende deur blijven als je al binnen staat.
    totPui(van: Plaats, richting: Plaats, ver: number) {
      const [x, z] = [van.x - ox - ax, van.z - oz - az];
      const naarBuiten = dx * richting.z - dz * richting.x;
      if (naarBuiten <= 0) return ver;
      const t = (dz * x - dx * z) / naarBuiten;
      if (t < 0 || t >= ver) return ver;
      const y = van.y + richting.y * t;
      const langs = ((x + t * richting.x) * dx + (z + t * richting.z) * dz) / lengte;
      return langs >= -0.2 && langs <= lengte + 0.2 && y >= HAL_Y && y <= dakhoogte(TRAP.deur[0]) ? t : ver;
    },
    omtrek: GRASDAK.map(([x, z]): Punt => [x + ox, z + oz]),
    dicht: (x: number, y: number, z: number) => afstand([x - ox, z - oz]) < 90 && dichtBijBieb([x - ox, y, z - oz]),
  };
}
