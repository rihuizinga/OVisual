import { laatjeVan, LAATJES } from '../laatjes.ts';
import { type Indeling, plekVoor, type Standplaats } from '../logica/indeling.ts';
import { AANDACHT, type Houding, type Werkstand } from '../logica/status.ts';
import { veilig } from './maten.ts';
import { naambordje } from './naambordje.ts';
import { tekenPoppetje } from './poppetje.ts';

export interface Figuur extends Werkstand {
  plek: Standplaats;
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

const uitroep = `<g class="uitroep" transform="translate(56 -196)"><path d="M-22-24 h44 v40 h-26 l-14 14 v-14 h-4Z" fill="#fff"
      stroke="#b3260a"
  stroke-width="4" stroke-linejoin="round"/><path d="M0-16 V0 M0 7 v3" stroke="#b3260a" stroke-width="7" stroke-linecap="round"/></g>`;

export function figuurSvg(figuur: Figuur, maat: number): string {
  const { rol, zin, taak, houding, plek, bord } = figuur;
  const aandacht = AANDACHT.includes(bord);
  const label = `${rol}: ${zin}. Taak: ${taak.omschrijving}${aandacht ? `. ${bord}` : ''}`;
  return `<g class="agent" data-agent="${veilig(rol)}" role="button" tabindex="0" aria-label="${veilig(label)}">
    ${tekenPoppetje(rol, houding, plek.zit)}${aandacht ? uitroep : ''}${naambordje(figuur, maat, plek.thuis)}</g>`;
}
