import { computervakken } from '../logica/computers.ts';
import { SAMEN } from '../logica/drukte.ts';
import { opBordvolgorde, oordeel } from '../logica/bordstand.ts';
import { klokstand } from '../logica/klok.ts';
import { type Indeling, maakIndeling } from '../logica/indeling.ts';
import { rommelOp, werkstanden } from '../logica/status.ts';
import type { Stand } from '../typen.ts';
import { lijstvlak, tekenBord, tekenRegels } from './bord.ts';
import { figuurSvg, zetNeer } from './figuur.ts';
import { bureaurollen, type Ding, openBoeken, tekenAchtergrond, vloerdingen } from './kamer.ts';
import { tekenKast } from './kast.ts';
import { maakHopen } from './rommel.ts';

export const FILTERS = '<defs><filter id="grijs"><feColorMatrix type="saturate" values="0.15"/></filter></defs>';

/** De hele kamer als stilstaande tekening, met dezelfde onderdelen als de levende kamer. */
export function tekenKamer(stand: Stand, vorm: Indeling['vorm'] = 'staand'): string {
  const moment = Date.parse(stand.gemaakt);
  const rollen = bureaurollen(stand);
  const standen = werkstanden(stand, moment, true);
  const computers = computervakken(stand, new Map(stand.computer && [[SAMEN, stand.computer]]), standen, moment);
  const indeling = maakIndeling(vorm, rollen, stand.laatjes.length, computers.length);
  const problemen = rommelOp(stand, moment);
  const figuren = zetNeer(indeling, standen);
  const dingen: Ding[] = [
    ...vloerdingen(indeling, figuren, maakHopen(indeling, problemen), rollen, computers),
    ...figuren.map((figuur) => ({
      sleutel: figuur.rol,
      plek: figuur.plek,
      svg: figuurSvg(figuur, indeling.letter.klein),
    })),
  ].sort((a, b) => a.plek.y - b.plek.y);
  const vlak = lijstvlak(indeling).lijst;
  const maat = `viewBox="0 0 ${indeling.breedte} ${indeling.hoogte}" width="${indeling.breedte}" height="${indeling.hoogte}"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" ${maat} font-family="Inter, system-ui, sans-serif" fill="#0b1b4d">${FILTERS}
    ${tekenAchtergrond(indeling, problemen, klokstand(moment))}
    ${tekenKast(indeling, { laatjes: stand.laatjes, rommel: problemen, open: openBoeken(stand, moment), letter: indeling.letter.groot })}
    ${tekenBord(indeling, standen.length, oordeel(problemen, stand.github, moment))}
    <svg x="${vlak.x}" y="${vlak.y}" width="${vlak.b}" height="${vlak.h}" viewBox="0 0 ${vlak.b} ${vlak.h}">
      ${tekenRegels(indeling, opBordvolgorde(standen), moment).replace('viewBox', `width="${vlak.b}" viewBox`)}</svg>
    ${dingen.map(({ plek, svg }) => `<g transform="translate(${plek.x.toFixed(1)} ${plek.y.toFixed(1)})">${svg}</g>`).join('')}</svg>`;
}
