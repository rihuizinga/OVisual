import { maakIndeling } from '../logica/indeling.ts';
import { rommelOp, vraagtAandacht, type Werkstand, werkstanden } from '../logica/status.ts';
import { tekenBord } from '../tekening/bord.ts';
import { zetNeer } from '../tekening/figuur.ts';
import { bureaurollen, oordeel, openBoeken, tekenAchtergrond } from '../tekening/kamer.ts';
import { tekenKast } from '../tekening/kast.ts';
import { type Hoop, maakHopen } from '../tekening/rommel.ts';
import { FILTERS, klokstand } from '../tekening/teken.ts';
import type { Probleem, Stand } from '../typen.ts';
import { vul } from './vul.ts';
import { maakVloer } from './vloer.ts';

const LAGEN = ['achter', 'kast', 'bord', 'vloer'] as const;

export interface Beeld {
  standen: Werkstand[];
  hopen: Hoop[];
  problemen: Probleem[];
}

const lichtVan = (uur: number) => (uur >= 8 && uur < 17 ? 'dag' : uur >= 6 && uur < 21 ? 'avond' : 'nacht');

export function maakToneel(svg: SVGSVGElement) {
  svg.innerHTML = `${FILTERS}${LAGEN.map((laag) => `<g data-laag="${laag}"></g>`).join('')}`;
  const lagen = Object.fromEntries(LAGEN.map((naam) => [naam, svg.querySelector<SVGGElement>(`[data-laag="${naam}"]`)!]));
  let vorm = '';

  const vulVloer = maakVloer(lagen.vloer!);

  return function toon(stand: Stand, moment: number, isNu: boolean): Beeld {
    const nieuweVorm = innerWidth < 900 ? 'staand' : 'liggend';
    const rollen = bureaurollen(stand);
    const indeling = maakIndeling(nieuweVorm, rollen, stand.laatjes.length);
    svg.setAttribute('viewBox', `0 0 ${indeling.breedte} ${indeling.hoogte}`);
    const problemen = rommelOp(stand, moment);
    const standen = werkstanden(stand, moment, isNu);
    const hopen = maakHopen(indeling, problemen);
    const aandacht = new Set(rollen.filter((rol) => vraagtAandacht(stand, rol, moment)));
    const [uren, minuten] = klokstand(moment);
    svg.dataset.licht = lichtVan(uren);
    // De wijzers draaien via de stijl; de tekening zelf blijft gelijk zolang de rommel gelijk blijft.
    vul(lagen.achter!, tekenAchtergrond(indeling, problemen, 0, 0));
    svg.style.setProperty('--uur', `${uren * 30 + minuten / 2}deg`);
    svg.style.setProperty('--minuut', `${minuten * 6}deg`);
    vul(
      lagen.kast!,
      tekenKast(indeling, { laatjes: stand.laatjes, rommel: problemen, open: openBoeken(stand, moment), letter: indeling.letter.groot }),
    );
    vul(lagen.bord!, tekenBord(indeling, standen, oordeel(problemen)));
    vulVloer(indeling, zetNeer(indeling, standen), hopen, rollen, aandacht, vorm !== nieuweVorm);
    vorm = nieuweVorm;
    return { standen, hopen, problemen };
  };
}
