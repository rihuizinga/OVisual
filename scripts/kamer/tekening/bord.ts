import { BORDKOP, BORDVOET, bordregel, type Indeling } from '../logica/indeling.ts';
import { tijdOpBord } from '../logica/bordstand.ts';
import type { Bordstatus, Werkstand } from '../logica/status.ts';
import { passend, tekst, veilig } from './maten.ts';
import { naambord, rolnaam, uiterlijkVan } from './rollen.ts';

const BORDKLEUR: Record<Bordstatus, string> = {
  'Aan het werk': '#8dffb4',
  'Wacht op aansluiting': '#ffe27a',
  Klaar: '#bcd4ff',
  Beschikbaar: '#ffffff',
  Onbekend: '#ff9d8a',
  'Op eigen computer': '#8dffb4',
  'Werkt, lang geen verslag': '#8dffb4',
  'Even stil': '#ffe27a',
  Uit: '#aab4c8',
  'Begint net': '#ffe08a',
  'Vraag aan jou': '#ffb3a3',
};

/** Het vertrekbord aan de muur, zonder de regels: die liggen er als een lijst overheen die je kunt schuiven. */
export function tekenBord({ bord, letter }: Indeling, aantal: number, oordeel: [string, string]): string {
  const { x, y, b, h } = bord;
  const maat = letter.klein;
  const zinnen = oordeel.map((zin, i) =>
    tekst(passend(zin, b - 48, maat * 0.97), x + 24, y + 88 + i * maat * 1.12, maat * 0.97, 'fill="#ffc917" font-weight="600"'),
  );
  return `<g class="bord">
    <path d="M${x + 60} ${y - 30} V${y} M${x + b - 60} ${y - 30} V${y}" stroke="#3d4654" stroke-width="8"/>
    <rect x="${x}" y="${y}" width="${b}" height="${h}" rx="12" fill="#003082" stroke="#ffffff" stroke-width="5"/>
    <rect x="${x + 12}" y="${y + BORDKOP - 34}" width="${b - 24}" height="${h - BORDKOP + 22}" rx="6" fill="#071a45"/>
    <g data-bord="1" role="button" tabindex="0" aria-label="Hoe staat het ervoor? Lees de stand en alle ${aantal} taken.">
      <rect x="${x + 6}" y="${y + 6}" width="${b - 12}" height="${BORDKOP - 44}" fill="transparent"/>
      ${tekst('Huiskamer OVisual', x + 24, y + 50, 42, 'font-weight="700" fill="#ffffff"')}
      ${tekst('Lees meer ›', x + b - 24, y + 48, maat, 'text-anchor="end" fill="#ffffff" text-decoration="underline"')}
      ${zinnen.join('')}</g></g>`;
}

/** Het deel van het bord waar de regels staan, en de strook daaronder die zegt hoeveel er nog volgen. */
export const lijstvlak = ({ bord: { x, y, b, h } }: Indeling) => ({
  lijst: { x: x + 12, y: y + BORDKOP - 28, b: b - 24, h: h - BORDKOP + 16 - BORDVOET },
  voet: { x: x + 12, y: y + h - 12 - BORDVOET, b: b - 24, h: BORDVOET },
});

/** Alle regels onder elkaar als eigen tekening: per agent de tijd van het laatste echte teken en de status. */
export function tekenRegels({ letter, vorm, bord }: Indeling, standen: Werkstand[], moment: number): string {
  const maat = letter.klein;
  const regel = bordregel(vorm);
  const breed = bord.b - 24;
  const [tijdX, rolX, statusX] = vorm === 'staand' ? [8, 178, 516] : [12, 146, 390];
  const regels = standen.map(({ rol, bord: status, laatst }, i) => {
    const hoogte = i * regel + regel / 2 + maat * 0.35;
    const tijd = tijdOpBord(laatst, moment);
    const past = Math.min(maat, (breed - statusX - 8) / (status.length * 0.53));
    const label = veilig(`${naambord(rol)}: ${status}, laatste teken ${tijd}`);
    return `<g data-agent="${veilig(rol)}" role="button" tabindex="0" aria-label="${label}">
      <rect y="${i * regel}" width="${breed}" height="${regel}" fill="${i % 2 ? '#0d2456' : 'transparent'}" pointer-events="all"/>
      <circle cx="${rolX}" cy="${hoogte - maat * 0.32}" r="11" fill="${uiterlijkVan(rol).kleur}" stroke="#fff" stroke-width="2.5"/>
      ${tekst(tijd, tijdX, hoogte, tijd.includes(':') ? maat : maat * 0.86, 'fill="#ffffff"')}
      ${tekst(passend(rolnaam(rol), statusX - rolX - 26, maat), rolX + 20, hoogte, maat, 'fill="#ffffff" font-weight="700"')}
      ${tekst(status, statusX, hoogte, Number(past.toFixed(1)), `fill="${BORDKLEUR[status]}" font-weight="600"`)}</g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${breed} ${standen.length * regel}">${regels.join('')}</svg>`;
}
