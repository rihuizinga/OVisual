import { isKeurmeester } from '../logica/status.ts';
import { ROLLEN, type Uiterlijk } from './ploeg/bekenden.ts';

export type { Uiterlijk };

/** Een keurmeester van iets is iemand anders dan de bouwer ervan. */
const TITEL = /keurmeester$/i;
const ANDERS: [RegExp, string][] = [
  [/architect|lead/i, 'Hoofdarchitect'],
  [/wereld|world/i, 'Wereld'],
  [/navigat/i, 'Navigatie'],
  [/personage|character/i, 'Personage'],
  [/trein|train/i, 'Trein'],
  [/station/i, 'Station'],
  [/omgeving|gebouw|stad/i, 'Omgeving'],
  [/^ux\b|gebruiker|ontwerp/i, 'UX'],
  [/reiziger|npc|mensen/i, 'Reizigers'],
  [/gesprek|dialo/i, 'Gesprekken'],
  [/geluid|audio/i, 'Geluid'],
  [/kamer/i, 'Huiskamer'],
  [/winkel|kassa/i, 'Winkel'],
  [/fiets/i, 'Fiets'],
  [/koerier|bode/i, 'Koerier'],
  [/schoon|opruim|clean/i, 'Schoonmaak'],
  [/^qa\b|controle|kwaliteit|toets|review/i, 'Controle'],
];

const KLEUREN = ['#5b7a3a', '#7a4e8f', '#a14b5b', '#3f6fa3', '#8a6d1f', '#2c8276', '#b5563c'];
const HUID = ['#f3cfae', '#f0c39b', '#e0a878', '#c98a5c', '#8d5a3a', '#6f452c'];
const HAAR = ['#241812', '#5b2f1a', '#a8432a', '#c97b2a', '#e2b04a', '#6b6f7a'];
const KAPSELS: Uiterlijk['kapsel'][] = ['kort', 'lang', 'knot', 'krul'];
const NAMEN = 'Anna Ben Cas Daan Eef Fleur Gijs Hanna Isa Joep Lotte Mees Noor Olaf Puck Roos Sem Teun Vera Yara'.split(' ');

/** Een vast getal bij een naam, zodat iemand er elke keer hetzelfde uitziet. */
const getalVan = (rol: string) => [...rol].reduce((getal, teken) => (getal * 31 + teken.charCodeAt(0)) >>> 0, 7);

/** Nieuwe rollen krijgen vanzelf een eigen naam en uiterlijk; niemand ontbreekt dus ooit. */
export function uiterlijkVan(rol: string): Uiterlijk {
  const keurt = isKeurmeester(rol);
  const bekend = ROLLEN[rol] ?? ROLLEN[ANDERS.find(([patroon]) => patroon.test(rol) && !TITEL.test(rol))?.[1] ?? ''];
  if (bekend) return bekend;
  const getal = getalVan(rol);
  const kies = <T>(uit: T[], deler: number) => uit[Math.floor(getal / deler) % uit.length]!;
  return {
    naam: rol === 'Hulpje' ? rol : kies(NAMEN, 1),
    kleur: kies(KLEUREN, 20),
    broek: '#3d4654',
    huid: kies(HUID, 140),
    haar: kies(HAAR, 840),
    kapsel: kies(KAPSELS, 5040),
    ...(keurt && { extra: 'jas' as const }),
    gereedschap: keurt ? 'klembord' : 'tas',
    vak: rol === 'Hulpje' ? 'Helpt met een losse taak' : keurt ? 'Kijkt werk van anderen na. Bouwt zelf niet' : `Werkt aan: ${rol}`,
  };
}

/** De rol zoals die op een bordje past: "Code Keurmeester" wordt "Keurt code". */
export function rolnaam(rol: string): string {
  if (!TITEL.test(rol)) return rol;
  const wat = rol.replace(TITEL, '').trim();
  return `Keurt ${wat === wat.toUpperCase() ? wat : wat.toLowerCase()}`;
}

export const naambord = (rol: string) => {
  const { naam } = uiterlijkVan(rol);
  return naam === rol ? rol : `${naam} · ${rolnaam(rol)}`;
};
