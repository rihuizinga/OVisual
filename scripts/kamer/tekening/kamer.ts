import type { Indeling, Plek } from '../logica/indeling.ts';
import { ONBEKEND, type Probleem, type Stand } from '../typen.ts';
import { kat, plaats, plant } from './figuren.ts';
import type { Figuur } from './figuur.ts';
import { veilig } from './maten.ts';
import { bank, bankVoor, bureau, deur, hanglamp, klok, koffiehoek, stoel, tafel } from './meubels.ts';
import { uiterlijkVan } from './rollen.ts';
import type { Hoop } from './rommel.ts';
import { tekenRuimte, tekenUitzicht } from './uitzicht.ts';

const VOLGORDE = [
  'Hoofdarchitect',
  'Wereld',
  'Trein',
  'Station',
  'Navigatie',
  'Personage',
  'Reizigers',
  'Gesprekken',
  'Geluid',
  'Huiskamer',
];
const rang = (rol: string) => VOLGORDE.indexOf(rol) + 1 || 99;

/** Iedereen die ooit een taak had, houdt een eigen bureau. */
export const bureaurollen = ({ taken }: Stand) =>
  [...new Set(taken.map(({ rol }) => rol))].filter((rol) => rol !== 'Hulpje').sort((a, b) => rang(a) - rang(b) || a.localeCompare(b));

/** Oordeel over de hoofdversie. Werk dat bij een agent nog niet af is, telt niet mee. */
export function oordeel(alle: Probleem[]): string {
  const problemen = alle.filter(({ rol }) => rol === ONBEKEND);
  const ernstig = problemen.filter(({ ernst }) => ernst === 'kritiek' || ernst === 'functioneel').length;
  if (ernstig > 0) return `${ernstig} ${ernstig === 1 ? 'ding is' : 'dingen zijn'} kapot`;
  const rest = problemen.filter(({ ernst }) => ernst !== 'mogelijk').length;
  if (rest === 0) return 'Opgeruimd';
  return `${rest < 12 ? 'Bijna netjes' : 'Rommelig'}: ${rest} ${rest === 1 ? 'ding' : 'dingen'} op te ruimen`;
}

const LIGT_OPEN = 5 * 60_000;

/** Boeken die nu open liggen: bestanden die in de laatste vijf minuten echt veranderd zijn. */
export const openBoeken = ({ gebeurtenissen }: Stand, moment: number) =>
  new Map(
    gebeurtenissen
      .filter(({ soort, tijd }) => soort === 'bestand' && Date.parse(tijd) <= moment && moment - Date.parse(tijd) < LIGT_OPEN)
      .map(({ bestanden, rol }) => [bestanden[0]!, uiterlijkVan(rol).kleur]),
  );

const LAMPEN: [number, string][] = [
  [0.5, '#e4572e'],
  [0.62, '#4fa678'],
  [0.38, '#ffc917'],
  [0.86, '#3f7fd6'],
];

const knop = (aan: boolean, soort: string, label: string) =>
  aan ? `data-soort="${soort}" role="button" tabindex="0" aria-label="${label}"` : '';

/** Alles wat stilstaat. Lampen gaan stuk van mislukte tests; de deur blokkeert als twee agents hetzelfde bestand bewerken. */
export function tekenAchtergrond(indeling: Indeling, problemen: Probleem[], uren: number, minuten: number): string {
  const kapot = problemen.filter(({ soort }) => soort === 'toets').length;
  const botsing = problemen.some(({ soort }) => soort === 'botsing');
  const lampen = LAMPEN.map(([deel, kleur], i) => plaats(hanglamp(kleur, 40 + (i % 2) * 34, i < kapot), indeling.breedte * deel, 0));
  return `${tekenUitzicht(indeling)}${tekenRuimte(indeling)}${plaats(klok(uren, minuten), indeling.klok.x, indeling.klok.y)}
    <g ${knop(botsing, 'botsing', 'De deur zit dicht: agents werken in hetzelfde bestand')}>
      ${plaats(deur(botsing), indeling.deur.x, indeling.deur.y)}</g>
    <g ${knop(kapot > 0, 'toets', `Kapotte lampen: ${kapot} mislukte tests`)}>${lampen.join('')}</g>`;
}

/** Iets op de vloer. Wat lager in beeld staat, staat vooraan. */
export interface Ding {
  sleutel: string;
  plek: Plek;
  svg: string;
}

function meubels({ tafel: t, bank: b, koffie: k, stoel: s, kat: c, breedte }: Indeling): Ding[] {
  return [
    { sleutel: 'tafel', plek: t, svg: tafel },
    { sleutel: 'koffie', plek: k, svg: koffiehoek },
    { sleutel: 'bank', plek: { x: b.x, y: b.y - 40 }, svg: plaats(bank, 0, 40) },
    { sleutel: 'bankvoor', plek: b, svg: bankVoor },
    { sleutel: 'stoel', plek: s, svg: stoel },
    { sleutel: 'kat', plek: c, svg: `<g class="kat">${plaats(kat, 0, 0, 0, 0.8)}</g>` },
    { sleutel: 'plant', plek: { x: breedte - 66, y: s.y - 170 }, svg: plaats(plant, 0, -30, 0, 0.9) },
  ];
}

export function vloerdingen(indeling: Indeling, figuren: Figuur[], hopen: Hoop[], rollen: string[]): Ding[] {
  const bureaus = rollen.map((rol): Ding => {
    const figuur = figuren.find((f) => f.rol === rol);
    const actief = figuur !== undefined && !['koffie', 'wacht', 'onbekend'].includes(figuur.houding);
    return { sleutel: `bureau:${rol}`, plek: indeling.bureaus[rol]!, svg: bureau(rol, actief ? figuur.bestanden.length : 0, actief) };
  });
  const rommel = hopen.map(({ sleutel, plek, tekening, label }): Ding => ({
    sleutel: `hoop:${sleutel}`,
    plek,
    svg: `<g class="hoop" data-hoop="${veilig(sleutel)}" role="button" tabindex="0" aria-label="${veilig(label)}">
      <rect x="-40" y="-34" width="80" height="68" fill="transparent"/>${tekening}</g>`,
  }));
  return [...meubels(indeling), ...bureaus, ...rommel];
}
