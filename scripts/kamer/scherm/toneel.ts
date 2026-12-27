import { opBordvolgorde, oordeel } from '../logica/bordstand.ts';
import { type Computervak, computervakken } from '../logica/computers.ts';
import { rommelOp, type Werkstand, werkstanden } from '../logica/status.ts';
import { BORDREGELS, bordregel, maakIndeling } from '../logica/indeling.ts';
import { tekenBord } from '../tekening/bord.ts';
import { zetNeer } from '../tekening/figuur.ts';
import { bureaurollen, type Meetstand, openBoeken, tekenAchtergrond } from '../tekening/kamer.ts';
import { tekenKast } from '../tekening/kast.ts';
import { type Hoop, maakHopen } from '../tekening/rommel.ts';
import { FILTERS } from '../tekening/teken.ts';
import type { Probleem, Stand } from '../typen.ts';
import type { maakBordlijst } from './bordlijst.ts';
import { vul } from './vul.ts';
import { maakVloer } from './vloer.ts';

const STILSTAAND = { uren: 0, minuten: 0, seconden: 0 };
const LAGEN = ['achter', 'kast', 'bord', 'vloer'] as const;

export interface Beeld {
  standen: Werkstand[];
  hopen: Hoop[];
  problemen: Probleem[];
  computers: Computervak[];
}

/** Op een gekanteld telefoonscherm is weinig hoogte; de lijst mag dan niet het hele scherm vullen. */
function bordrijen(vorm: 'staand' | 'liggend'): number {
  if (vorm === 'liggend') return BORDREGELS;
  const regel = (bordregel(vorm) * innerWidth) / 1080;
  return Math.max(3, Math.min(BORDREGELS, Math.floor((innerHeight * 0.6) / regel)));
}

export function maakToneel(svg: SVGSVGElement, bordlijst: ReturnType<typeof maakBordlijst>) {
  svg.innerHTML = `${FILTERS}${LAGEN.map((laag) => `<g data-laag="${laag}"></g>`).join('')}`;
  const lagen = Object.fromEntries(LAGEN.map((naam) => [naam, svg.querySelector<SVGGElement>(`[data-laag="${naam}"]`)!]));
  let vorm = '';

  const vulVloer = maakVloer(lagen.vloer!);

  return function toon(stand: Stand, moment: number, isNu: boolean, { metingen, gelezen }: Meetstand): Beeld {
    const nieuweVorm = innerWidth < 900 ? 'staand' : 'liggend';
    const rollen = bureaurollen(stand);
    const standen = werkstanden(stand, moment, isNu);
    const computers = computervakken(stand, metingen, standen, gelezen);
    const indeling = maakIndeling(nieuweVorm, rollen, stand.laatjes.length, computers.length, bordrijen(nieuweVorm));
    svg.setAttribute('viewBox', `0 0 ${indeling.breedte} ${indeling.hoogte}`);
    const problemen = rommelOp(stand, moment);
    const hopen = maakHopen(indeling, problemen);
    // De wijzers draaien via de stijl (zie wandklok); de tekening zelf blijft gelijk zolang de rommel gelijk blijft.
    vul(lagen.achter!, tekenAchtergrond(indeling, problemen, STILSTAAND));
    vul(
      lagen.kast!,
      tekenKast(indeling, { laatjes: stand.laatjes, rommel: problemen, open: openBoeken(stand, moment), letter: indeling.letter.groot }),
    );
    vul(lagen.bord!, tekenBord(indeling, standen.length, oordeel(problemen, stand.github, moment)));
    bordlijst(indeling, opBordvolgorde(standen), moment);
    vulVloer(indeling, zetNeer(indeling, standen), hopen, rollen, computers, vorm !== nieuweVorm);
    vorm = nieuweVorm;
    return { standen, hopen, problemen, computers };
  };
}
