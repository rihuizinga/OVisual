import { Romp } from '../treinGeometrie';
import { bakgrenzen, type Treinvorm } from '../treinvorm';
import { leesZijkant, type Rechthoek } from './lees';
import { maakPlan } from './maakPlan';
import maten from './proefmaten.json';
import { soortVan } from './soorten';

/** Alleen voor tests: maten uit de tekeningen van NS, omdat de tekeningen zelf niet in de repo staan. */
type Maten = Record<string, {
  breedte: number; hoogte: number; vloer: number; ruiten: number[]; boven: number[]; onder: number[];
}>;

export const PROEFTREINEN = Object.keys(maten);

/** Rijtjes van plek en waarde, terug naar een waarde per kolom. */
function pakUit(rij: number[], lengte: number): number[] {
  const uit: number[] = [];
  for (let i = 0; i < rij.length; i += 2) while (uit.length < (rij[i + 2] ?? lengte)) uit.push(rij[i + 1]!);
  return uit;
}

export function proefdeel(beeld: string) {
  const { breedte, hoogte, vloer, ruiten, boven, onder } = (maten as Maten)[beeld]!;
  const vorm: Treinvorm = { breedte, hoogte, vloer, boven: pakUit(boven, breedte), onder: pakUit(onder, breedte), symmetrisch: true };
  const vlakken: Rechthoek[] = [];
  for (let i = 0; i < ruiten.length; i += 4) {
    const [x0, x1, y0, y1] = ruiten.slice(i, i + 4) as [number, number, number, number];
    vlakken.push({ x0, x1, y0, y1 });
  }
  const romp = new Romp(vorm, bakgrenzen(beeld, 4));
  const soort = soortVan(beeld);
  return { vorm, romp, soort, beeld, plan: maakPlan({ romp, beeld, soort, zijkant: leesZijkant(vlakken, breedte, hoogte, soort) }) };
}
