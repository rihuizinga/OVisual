import { BORDKOP, bordregel, type Indeling } from '../logica/indeling.ts';
import { type Bordstatus, heeftBureau, klokTijd, type Werkstand } from '../logica/status.ts';
import { passend, tekst, veilig } from './maten.ts';
import { naambord, rolnaam, uiterlijkVan } from './rollen.ts';

const BORDKLEUR: Record<Bordstatus, string> = {
  'Aan het werk': '#8dffb4',
  'In reparatie': '#ffb066',
  'Wacht op aansluiting': '#ffe27a',
  'Wacht op controle': '#ffe27a',
  Vertrokken: '#bcd4ff',
  Afgerond: '#bcd4ff',
  Beschikbaar: '#ffffff',
  Onbekend: '#ff9d8a',
  'Op eigen computer': '#8dffb4',
  'Heeft hulp nodig': '#ffb3a3',
};

/** Het vertrekbord aan de muur: per agent de tijd van de laatste echte handeling en de status. */
export function tekenBord({ bord, letter, vorm }: Indeling, standen: Werkstand[], oordeel: [string, string]): string {
  const { x, y, b, h } = bord;
  const maat = letter.klein;
  const regel = bordregel(vorm);
  const [tijdX, rolX, statusX] = vorm === 'staand' ? [18, 152, 526] : [24, 130, 380];
  const rang = ({ rol, bord: status }: Werkstand) => (status === 'Heeft hulp nodig' ? 0 : heeftBureau(rol) ? 1 : 2);
  const opBord = standen.toSorted((a, b) => rang(a) - rang(b));
  const regels = opBord.slice(0, Math.round((h - BORDKOP) / regel)).map(({ rol, bord: status, laatst }, i) => {
    const hoogte = y + BORDKOP + 14 + i * regel;
    return `<g data-agent="${veilig(rol)}" role="button" tabindex="0" aria-label="${veilig(`${naambord(rol)}: ${status}`)}">
      <rect x="${x + 12}" y="${hoogte - regel * 0.66}" width="${b - 24}" height="${regel}" fill="transparent"/><circle cx="${x + rolX}"
      cy="${hoogte - maat * 0.32}" r="11" fill="${uiterlijkVan(rol).kleur}"
      stroke="#fff" stroke-width="2.5"/>
      ${tekst(klokTijd(laatst), x + tijdX, hoogte, maat, 'fill="#ffffff"')}
      ${tekst(passend(rolnaam(rol), statusX - rolX - 26, maat), x + rolX + 22, hoogte, maat, 'fill="#ffffff" font-weight="700"')}
      ${tekst(passend(status, b - statusX, maat), x + statusX, hoogte, maat, `fill="${BORDKLEUR[status]}" font-weight="600"`)}</g>`;
  });
  const zinnen = oordeel.map((zin, i) => tekst(zin, x + 24, y + 92 + i * maat * 1.12, maat * 0.97, 'fill="#ffc917" font-weight="600"'));
  return `<g class="bord">
    <path d="M${x + 60} ${y - 30} V${y} M${x + b - 60} ${y - 30} V${y}" stroke="#3d4654" stroke-width="8"/>
    <rect x="${x}" y="${y}" width="${b}" height="${h}" rx="12" fill="#003082" stroke="#ffffff" stroke-width="5"/>
    <rect x="${x + 12}" y="${y + BORDKOP - 34}" width="${b - 24}" height="${h - BORDKOP + 22}" rx="6" fill="#071a45"/>
    <g data-bord="1" role="button" tabindex="0" aria-label="Hoe staat het ervoor? Lees de stand en alle ${standen.length} taken.">
      <rect x="${x + 6}" y="${y + 6}" width="${b - 12}" height="${BORDKOP - 44}" fill="transparent"/>
      ${tekst('Huiskamer OVisual', x + 24, y + 50, 42, 'font-weight="700" fill="#ffffff"')}
      ${tekst('Lees meer ›', x + b - 24, y + 48, maat, 'text-anchor="end" fill="#ffffff" text-decoration="underline"')}
      ${zinnen.join('')}</g>
    ${regels.join('')}</g>`;
}
