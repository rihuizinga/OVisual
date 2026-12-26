import { BORDKOP, bordregel, type Indeling } from '../logica/indeling.ts';
import { type Bordstatus, heeftBureau, klokTijd, type Werkstand } from '../logica/status.ts';
import { passend, tekst } from './maten.ts';
import { rolnaam, uiterlijkVan } from './rollen.ts';

const BORDKLEUR: Record<Bordstatus, string> = {
  'Aan het werk': '#8dffb4',
  'In reparatie': '#ffb066',
  'Wacht op aansluiting': '#ffe27a',
  'Wacht op controle': '#ffe27a',
  Vertrokken: '#bcd4ff',
  Afgerond: '#bcd4ff',
  Beschikbaar: '#ffffff',
  Onbekend: '#ff9d8a',
};

/** Het vertrekbord aan de muur: per agent de tijd van de laatste echte handeling en de status. */
export function tekenBord({ bord, letter, vorm }: Indeling, standen: Werkstand[], oordeel: [string, string]): string {
  const { x, y, b, h } = bord;
  const maat = letter.groot;
  const regel = bordregel(vorm);
  const [tijdX, rolX, statusX] = vorm === 'staand' ? [24, 138, 418] : [24, 130, 380];
  const opBord = [...standen.filter(({ rol }) => heeftBureau(rol)), ...standen.filter(({ rol }) => !heeftBureau(rol))];
  const regels = opBord.slice(0, Math.round((h - BORDKOP) / regel)).map(({ rol, bord: status, laatst }, i) => {
    const hoogte = y + BORDKOP + 14 + i * regel;
    return `<circle cx="${x + rolX}" cy="${hoogte - maat * 0.32}" r="11" fill="${uiterlijkVan(rol).kleur}"
      stroke="#fff" stroke-width="2.5"/>
      ${tekst(klokTijd(laatst), x + tijdX, hoogte, maat, 'fill="#ffffff"')}
      ${tekst(passend(rolnaam(rol), statusX - rolX - 26, maat), x + rolX + 22, hoogte, maat, 'fill="#ffffff" font-weight="700"')}
      ${tekst(passend(status, b - statusX - 10, maat), x + statusX, hoogte, maat, `fill="${BORDKLEUR[status]}" font-weight="600"`)}`;
  });
  const zinnen = oordeel.map((zin, i) => tekst(zin, x + 24, y + 92 + i * maat * 1.25, maat * 0.97, 'fill="#ffc917" font-weight="600"'));
  return `<g class="bord" data-bord="1" role="button" tabindex="0" aria-label="Vertrekbord met ${standen.length} taken. Open alle details.">
    <path d="M${x + 60} ${y - 30} V${y} M${x + b - 60} ${y - 30} V${y}" stroke="#3d4654" stroke-width="8"/>
    <rect x="${x}" y="${y}" width="${b}" height="${h}" rx="12" fill="#003082" stroke="#ffffff" stroke-width="5"/>
    <rect x="${x + 12}" y="${y + BORDKOP - 34}" width="${b - 24}" height="${h - BORDKOP + 22}" rx="6" fill="#071a45"/>
    ${tekst('Huiskamer OVisual', x + 24, y + 50, 42, 'font-weight="700" fill="#ffffff"')}
    ${zinnen.join('')}${regels.join('')}</g>`;
}
