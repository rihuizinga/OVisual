import type { Computervak } from '../../logica/computers.ts';
import { type Drukte, DRUKTEWOORD } from '../../logica/drukte.ts';
import { COMPUTERRIJ, type Indeling } from '../../logica/indeling.ts';
import { tekst, veilig } from '../maten.ts';
import { rolnaam } from '../rollen.ts';

const GRIJS = '#b9c0ce';
const KLEUR: Record<Drukte, string> = { rustig: '#5fd08a', druk: '#ffc917', overvol: '#ff9d8a', stil: GRIJS, uit: GRIJS, leeg: GRIJS };
const MAAT = 41;
/** Een lange naam wordt iets smaller, zodat hij in het vak past en toch even hoog blijft. */
const smaller = (woord: string, vak: number) =>
  woord.length * 23 > vak - 26 ? ` textLength="${vak - 26}" lengthAdjust="spacingAndGlyphs"` : '';

/** Een ventilator met drie bladen. Hoe drukker, hoe sneller hij draait; de snelheid staat in de stijl. */
const ventilator = (soort: Drukte, vak: number) => `<g transform="translate(${vak / 2} -112)">
  <circle r="42" fill="#0b1b4d" stroke="${KLEUR[soort]}" stroke-width="7"/>
  <g class="ventilator ${soort}"><circle r="34" fill="transparent"/>
    <path d="M0 0 Q-20-16-6-32 Q14-30 0 0 M0 0 Q24-9 31 11 Q19 27 0 0 M0 0 Q-4 25-25 21 Q-33 3 0 0" fill="${KLEUR[soort]}"/></g>
  <circle r="6" fill="#ffffff"/></g>`;

function tekenVak({ naam: rol, soort }: Computervak, vak: number): string {
  const naam = rolnaam(rol);
  const midden = 'text-anchor="middle" font-weight="700"';
  const woord = DRUKTEWOORD[soort];
  const label = `Computer ${naam}: ${woord.toLowerCase()}. Bekijk waarmee.`;
  return `<g data-computer="${veilig(rol)}" role="button" tabindex="0" aria-label="${veilig(label)}">
    <rect x="5" y="-216" width="${vak - 10}" height="212" rx="10" fill="#33415f"/>
    ${tekst(naam, vak / 2, -172, MAAT, `${midden} fill="#ffffff"${smaller(naam, vak)}`)}${ventilator(soort, vak)}
    ${tekst(woord, vak / 2, -20, MAAT, `${midden} fill="${KLEUR[soort]}"${smaller(woord, vak)}`)}</g>`;
}

/** Een lage kast met alle computers. Zijn het er veel, dan komen er planken bij; de letters blijven even groot. */
export function tekenComputers(vakken: Computervak[], { kolommen, rijen, vak }: Indeling['computers']): string {
  const [breed, hoog] = [kolommen * vak + 20, rijen * COMPUTERRIJ + 12];
  const inhoud = vakken.map((een, i) => {
    const [x, y] = [(i % kolommen) * vak - breed / 2 + 10, (Math.floor(i / kolommen) - rijen + 1) * COMPUTERRIJ];
    return `<g transform="translate(${x} ${y})">${tekenVak(een, vak)}</g>`;
  });
  return `<ellipse cy="8" rx="${breed / 2 + 8}" ry="14" fill="#2a1a08" opacity="0.2"/>
    <rect x="${-breed / 2}" y="${8 - hoog}" width="${breed}" height="${hoog}" rx="12" fill="#1d2a45"/>${inhoud.join('')}`;
}
