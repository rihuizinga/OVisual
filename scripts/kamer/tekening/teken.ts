import { type Indeling, maakIndeling } from '../logica/indeling.ts';
import { rommelOp, vraagtAandacht, werkstanden } from '../logica/status.ts';
import type { Stand } from '../typen.ts';
import { tekenBord } from './bord.ts';
import { figuurSvg, zetNeer } from './figuur.ts';
import { bureaurollen, type Ding, oordeel, openBoeken, tekenAchtergrond, vloerdingen } from './kamer.ts';
import { tekenKast } from './kast.ts';
import { maakHopen } from './rommel.ts';

export const FILTERS = '<defs><filter id="grijs"><feColorMatrix type="saturate" values="0.15"/></filter></defs>';

/** Uren en minuten in Nederland. */
export function klokstand(moment: number): [number, number] {
  const tijd = new Date(moment).toLocaleTimeString('nl-NL', { timeZone: 'Europe/Amsterdam', hourCycle: 'h23' });
  const [uren, minuten] = tijd.split(':').map(Number);
  return [uren!, minuten!];
}

/** De hele kamer als stilstaande tekening, met dezelfde onderdelen als de levende kamer. */
export function tekenKamer(stand: Stand, vorm: Indeling['vorm'] = 'staand'): string {
  const moment = Date.parse(stand.gemaakt);
  const rollen = bureaurollen(stand);
  const indeling = maakIndeling(vorm, rollen, stand.laatjes.length);
  const problemen = rommelOp(stand, moment);
  const standen = werkstanden(stand, moment, true);
  const figuren = zetNeer(indeling, standen);
  const dingen: Ding[] = [
    ...vloerdingen(indeling, figuren, maakHopen(indeling, problemen), rollen),
    ...figuren.map((figuur) => ({
      sleutel: figuur.rol,
      plek: figuur.plek,
      svg: figuurSvg(figuur, indeling.letter.klein, vraagtAandacht(stand, figuur.rol, moment)),
    })),
  ].sort((a, b) => a.plek.y - b.plek.y);
  const maat = `viewBox="0 0 ${indeling.breedte} ${indeling.hoogte}" width="${indeling.breedte}" height="${indeling.hoogte}"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" ${maat} font-family="Inter, system-ui, sans-serif" fill="#0b1b4d">${FILTERS}
    ${tekenAchtergrond(indeling, problemen, ...klokstand(moment))}
    ${tekenKast(indeling, { laatjes: stand.laatjes, rommel: problemen, open: openBoeken(stand, moment), letter: indeling.letter.groot })}
    ${tekenBord(indeling, standen, oordeel(problemen))}
    ${dingen.map(({ plek, svg }) => `<g transform="translate(${plek.x.toFixed(1)} ${plek.y.toFixed(1)})">${svg}</g>`).join('')}</svg>`;
}
