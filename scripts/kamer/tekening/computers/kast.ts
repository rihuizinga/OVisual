import type { Computer } from '../../typen.ts';
import { COMPUTERS, drukte, type Drukte, DRUKTEWOORD } from '../../logica/drukte.ts';
import { tekst } from '../maten.ts';

const KLEUR: Record<Drukte, string> = { rustig: '#5fd08a', druk: '#ffc917', overvol: '#ff9d8a', stil: '#b9c0ce', leeg: '#b9c0ce' };
const VAK = 204;
const MAAT = 41;
/** Een lange naam wordt iets smaller, zodat hij in het vak past en toch even hoog blijft. */
const SMALLER = ` textLength="${VAK - 26}" lengthAdjust="spacingAndGlyphs"`;
const BREED = COMPUTERS.length * VAK + 20;

/** Een ventilator met drie bladen. Hoe drukker, hoe sneller hij draait; de snelheid staat in de stijl. */
const ventilator = (soort: Drukte) => `<g transform="translate(${VAK / 2} -112)">
  <circle r="42" fill="#0b1b4d" stroke="${KLEUR[soort]}" stroke-width="7"/>
  <g class="ventilator ${soort}"><circle r="34" fill="transparent"/>
    <path d="M0 0 Q-20-16-6-32 Q14-30 0 0 M0 0 Q24-9 31 11 Q19 27 0 0 M0 0 Q-4 25-25 21 Q-33 3 0 0" fill="${KLEUR[soort]}"/></g>
  <circle r="6" fill="#ffffff"/></g>`;

function vak(naam: string, soort: Drukte): string {
  const midden = 'text-anchor="middle" font-weight="700"';
  const woord = DRUKTEWOORD[soort];
  const label = `Computer ${naam}: ${woord.toLowerCase()}. Bekijk waarmee.`;
  return `<g data-computer="${naam}" role="button" tabindex="0" aria-label="${label}">
    <rect x="5" y="-216" width="${VAK - 10}" height="212" rx="10" fill="#33415f"/>
    ${tekst(naam, VAK / 2, -172, MAAT, `${midden} fill="#ffffff"${naam.length > 7 ? SMALLER : ''}`)}${ventilator(soort)}
    ${tekst(woord, VAK / 2, -20, MAAT, `${midden} fill="${KLEUR[soort]}"${woord.length > 8 ? SMALLER : ''}`)}</g>`;
}

/** Een lage kast met alle computers naast elkaar. */
export function tekenComputers(computers: Map<string, Computer>, nu: number): string {
  const vakken = COMPUTERS.map(
    (naam, i) => `<g transform="translate(${i * VAK - BREED / 2 + 10} 0)">${vak(naam, drukte(computers.get(naam), nu))}</g>`,
  );
  return `<ellipse cy="8" rx="${BREED / 2 + 8}" ry="14" fill="#2a1a08" opacity="0.2"/>
    <rect x="${-BREED / 2}" y="-226" width="${BREED}" height="234" rx="12" fill="#1d2a45"/>${vakken.join('')}`;
}
