import { tekenComputers } from './computers/kast.ts';
import type { Klokstand } from '../logica/klok.ts';
import type { Computervak } from '../logica/computers.ts';
import { aantalVan } from '../logica/inkorten.ts';
import { type Indeling, type Plek, SCRUMMASTER } from '../logica/indeling.ts';
import { heeftBureau, isKeurmeester } from '../logica/status.ts';
import { type Computer, ONBEKEND, type Probleem, type Stand } from '../typen.ts';
import { kat, plaats, plant } from './figuren.ts';
import type { Figuur } from './figuur.ts';
import { veilig } from './maten.ts';
import { bank, bankVoor, bureau, deur, hanglamp, keurplek, keurtafel, klok, koffiehoek, lessenaar, stoel, tafel } from './meubels.ts';
import { bureaubord } from './naambordje.ts';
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

/** Iedereen die ooit een taak had, houdt een eigen bureau. Wie nieuw is schuift achteraan aan, zodat niemand verhuist. */
export function bureaurollen({ taken }: Stand): string[] {
  const opVolgorde = taken.toSorted((a, b) => rang(a.rol) - rang(b.rol) || a.begonnen.localeCompare(b.begonnen));
  return [...new Set(opVolgorde.map(({ rol }) => rol))].filter(heeftBureau);
}

const telling = (aantal: number, een: string, meer: string) => `${aantal} ${aantal === 1 ? een : meer}`;

/** Twee zinnen: hoe de hoofdversie eraan toe is, en wat er nog ligt in werk dat niet is samengevoegd. */
export function oordeel(problemen: Probleem[]): [string, string] {
  const zeker = problemen.filter(({ ernst }) => ernst !== 'mogelijk');
  const hoofd = zeker.filter(({ rol }) => rol === ONBEKEND);
  const kapot = aantalVan(hoofd.filter(({ ernst }) => ernst === 'kritiek' || ernst === 'functioneel'));
  const lopend = aantalVan(zeker) - aantalVan(hoofd);
  const eerste =
    kapot > 0
      ? `${telling(kapot, 'ding', 'dingen')} kapot`
      : hoofd.length
        ? `${telling(aantalVan(hoofd), 'ding', 'dingen')} op te ruimen`
        : 'opgeruimd';
  return [`Hoofdversie: ${eerste}`, lopend ? `Loopt nog: ${telling(lopend, 'ding', 'dingen')} op te ruimen` : 'Loopt nog: opgeruimd'];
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
export function tekenAchtergrond(indeling: Indeling, problemen: Probleem[], tijd: Omit<Klokstand, 'licht'>): string {
  const kapot = problemen.filter(({ soort }) => soort === 'toets').length;
  const botsing = problemen.some(({ soort }) => soort === 'botsing');
  const lampen = LAMPEN.map(([deel, kleur], i) => plaats(hanglamp(kleur, 40 + (i % 2) * 34, i < kapot), indeling.breedte * deel, 0));
  return `${tekenUitzicht(indeling)}${tekenRuimte(indeling)}${plaats(klok(tijd), indeling.klok.x, indeling.klok.y)}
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

function meubels({ tafel: t, bank: b, koffie: k, stoel: s, kat: c, breedte, vorm }: Indeling): Ding[] {
  return [
    { sleutel: 'tafel', plek: t, svg: tafel },
    { sleutel: 'koffie', plek: k, svg: koffiehoek },
    { sleutel: 'bank', plek: { x: b.x, y: b.y - 40 }, svg: plaats(bank, 0, 40) },
    { sleutel: 'bankvoor', plek: b, svg: bankVoor },
    { sleutel: 'stoel', plek: s, svg: stoel },
    { sleutel: 'kat', plek: c, svg: `<g class="kat">${plaats(kat, 0, 0, 0, 0.8)}</g>` },
    {
      sleutel: 'plant',
      plek: vorm === 'staand' ? { x: breedte - 66, y: s.y - 170 } : { x: 1074, y: k.y - 150 },
      svg: plaats(plant, 0, -30, 0, 0.9),
    },
  ];
}

function tekenBureau(indeling: Indeling, rol: string, figuur: Figuur | undefined): Ding {
  const actief = figuur !== undefined && !['koffie', 'wacht', 'onbekend'].includes(figuur.houding);
  const bord = bureaubord(rol, figuur, indeling.letter.klein, indeling.bureaubreedte - 8);
  const breed = indeling.bureaubreedte;
  let svg = bureau(rol, actief ? figuur.bestanden.length : 0, actief, breed, bord);
  if (isKeurmeester(rol)) svg = keurplek(breed, bord);
  if (rol === SCRUMMASTER) svg = lessenaar(breed, bord);
  const knopje = figuur ? `<g data-agent="${veilig(rol)}">${svg}</g>` : svg;
  return { sleutel: `bureau:${rol}`, plek: indeling.bureaus[rol]!, svg: knopje };
}

/** Metingen van de computers, en het moment waarop de kijker ze ziet. */
export interface Meetstand {
  metingen: Map<string, Computer>;
  gelezen: number;
}

export function vloerdingen(indeling: Indeling, figuren: Figuur[], hopen: Hoop[], rollen: string[], computers: Computervak[]): Ding[] {
  const bureaus = rollen.map((rol) =>
    tekenBureau(
      indeling,
      rol,
      figuren.find((f) => f.rol === rol),
    ),
  );
  const rommel = hopen.map(({ sleutel, plek, tekening, label }): Ding => ({
    sleutel: `hoop:${sleutel}`,
    plek,
    svg: `<g class="hoop" data-hoop="${veilig(sleutel)}" role="button" tabindex="0" aria-label="${veilig(label)}">
      <rect x="-40" y="-34" width="80" height="68" fill="transparent"/>${tekening}</g>`,
  }));
  // Net iets hoger dan de naamborden, zodat die vooraan staan.
  const tafels = indeling.keurtafels.map(({ x, y }, i): Ding => {
    const links = Math.min(...rollen.filter(isKeurmeester).map((rol) => indeling.bureaus[rol]!.x));
    return { sleutel: `keurtafel:${i}`, plek: { x, y: y - 1 }, svg: keurtafel(2 * (x - links) + indeling.bureaubreedte) };
  });
  const kast = { sleutel: 'computers', plek: indeling.computers, svg: tekenComputers(computers, indeling.computers) };
  return [...meubels(indeling), kast, ...tafels, ...bureaus, ...rommel];
}
