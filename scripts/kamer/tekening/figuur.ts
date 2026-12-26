import { laatjeVan, LAATJES } from '../laatjes.ts';
import { type Indeling, type Plek, plekVoor } from '../logica/indeling.ts';
import type { Houding, Werkstand } from '../logica/status.ts';
import { veilig } from './maten.ts';
import { naambordje } from './naambordje.ts';
import { tekenPoppetje } from './poppetje.ts';

export interface Figuur extends Werkstand {
  plek: Plek & { zit: boolean };
}

/** Geeft iedereen een plek; wie dezelfde soort plek deelt, staat naast elkaar. */
export function zetNeer(indeling: Indeling, standen: Werkstand[]): Figuur[] {
  const perPlek = new Map<Houding, number>();
  return standen.map((stand) => {
    const nummer = perPlek.get(stand.houding) ?? 0;
    perPlek.set(stand.houding, nummer + 1);
    const laatje = LAATJES.findIndex(({ naam }) => stand.bestanden.some((pad) => laatjeVan(pad) === naam));
    return { ...stand, plek: plekVoor(indeling, stand.rol, stand.houding, nummer, laatje) };
  });
}

export const figuurSvg = (figuur: Figuur, maat: number) => `<g class="agent" data-agent="${veilig(figuur.rol)}" role="button" tabindex="0"
  aria-label="${veilig(`${figuur.rol}: ${figuur.zin}. Taak: ${figuur.taak.omschrijving}`)}">
  ${tekenPoppetje(figuur.rol, figuur.houding, figuur.plek.zit)}${naambordje(figuur, maat)}</g>`;
