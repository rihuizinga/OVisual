import type { Computervak } from '../logica/computers.ts';
import { type Indeling, type Plek, route } from '../logica/indeling.ts';
import { type Figuur, figuurSvg } from '../tekening/figuur.ts';
import { vloerdingen } from '../tekening/kamer.ts';
import type { Hoop } from '../tekening/rommel.ts';
import { maakLopers } from './lopen.ts';
import { vul } from './vul.ts';

const SVG = 'http://www.w3.org/2000/svg';

/** Meubels, rommel en agents op de vloer. Elk ding houdt zijn eigen knoop, zodat figuren kunnen lopen. */
export function maakVloer(laag: SVGGElement) {
  const dingen = new Map<string, { knoop: SVGGElement; plek: Plek }>();
  const lopers = maakLopers(sorteer);

  /** Wie lager in beeld staat, staat vooraan. Verplaatst alleen knopen die verkeerd staan. */
  function sorteer(): void {
    const hoogte = (sleutel: string, plek: Plek) => (lopers.plek(sleutel) ?? plek).y;
    const orde = [...dingen].sort(([a, x], [b, y]) => hoogte(a, x.plek) - hoogte(b, y.plek)).map(([, { knoop }]) => knoop);
    let volgende = laag.firstChild;
    for (const knoop of orde) {
      if (knoop === volgende) volgende = volgende.nextSibling;
      else laag.insertBefore(knoop, volgende);
    }
  }

  function zetDing(sleutel: string, plek: Plek, tekening: string): SVGGElement {
    let ding = dingen.get(sleutel);
    if (!ding) {
      ding = { knoop: document.createElementNS(SVG, 'g'), plek };
      dingen.set(sleutel, ding);
    }
    ding.plek = plek;
    vul(ding.knoop, tekening);
    return ding.knoop;
  }

  return function vulVloer(
    indeling: Indeling,
    figuren: Figuur[],
    hopen: Hoop[],
    rollen: string[],
    computers: Computervak[],
    meteen: boolean,
  ): void {
    const gezien = new Set<string>();
    for (const { sleutel, plek, svg: tekening } of vloerdingen(indeling, figuren, hopen, rollen, computers)) {
      gezien.add(sleutel);
      zetDing(sleutel, plek, tekening).setAttribute('transform', `translate(${plek.x.toFixed(1)} ${plek.y.toFixed(1)})`);
    }
    for (const figuur of figuren) {
      const sleutel = `agent:${figuur.rol}`;
      gezien.add(sleutel);
      const knoop = zetDing(sleutel, figuur.plek, figuurSvg(figuur, indeling.letter.klein));
      lopers.stuur(sleutel, knoop, route(indeling, lopers.plek(sleutel) ?? figuur.plek, figuur.plek), meteen);
    }
    for (const [sleutel, { knoop }] of dingen) {
      if (gezien.has(sleutel)) continue;
      knoop.remove();
      dingen.delete(sleutel);
      lopers.weg(sleutel);
    }
    sorteer();
  };
}
