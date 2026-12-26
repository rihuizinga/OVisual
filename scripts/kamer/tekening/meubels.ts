import type { Klokstand } from '../logica/klok.ts';
import { plaats } from './figuren.ts';
import { reeks } from './maten.ts';
import { voorwerpVan } from './poppetje.ts';
import { uiterlijkVan } from './rollen.ts';

export const klok = ({ uren, minuten, seconden }: Omit<Klokstand, 'licht'>) => `<g class="klok" role="img" aria-label="Klok">
  <circle r="66" fill="#003082"/><circle r="56" fill="#ffffff"/>
  ${reeks(12, (i) => `<path d="M0-51 V-41" stroke="#0b1b4d" stroke-width="6" transform="rotate(${i * 30})"/>`)}
  <path class="uur" d="M0 6 V-28" stroke="#0b1b4d" stroke-width="9" stroke-linecap="round"
      transform="rotate(${uren * 30 + minuten / 2})"/>
  <path class="minuut" d="M0 8 V-42" stroke="#0b1b4d" stroke-width="6" stroke-linecap="round" transform="rotate(${minuten * 6})"/>
  <g class="seconde" transform="rotate(${seconden * 6})"><path d="M0 12 V-34" stroke="#e4572e" stroke-width="3"/><circle cy="-34" r="6"
      fill="#e4572e"/></g>
  <circle r="6" fill="#0b1b4d"/></g>`;

/** Mislukte tests maken lampen kapot. */
export const hanglamp = (kleur: string, koord: number, kapot: boolean) => `<g class="lamp${kapot ? ' kapot' : ''}">
  <path d="M0 0 V${koord}" stroke="#3d4654" stroke-width="5"/>
  <path d="M-46 ${koord + 46} Q-42 ${koord} 0 ${koord} T46 ${koord + 46}Z" fill="${kapot ? '#6d7688' : kleur}"/>
  <ellipse cx="0" cy="${koord + 46}" rx="46" ry="9" fill="${kapot ? '#3d4654' : '#fff3c4'}"/>
  ${kapot ? `<path d="M-12 ${koord + 8} l10 14 -8 6 12 16" fill="none" stroke="#fff" stroke-width="4"/>` : ''}</g>`;

const kopje = `<path d="M-14-20 H14 L11 4 H-11Z" fill="#ffffff" stroke="#c9b79c" stroke-width="2.5"/>
  <path d="M-13-13 H13 L12-5 H-12Z" fill="#003082"/>`;

const BOEKKLEUREN = ['#ffc917', '#4fa678', '#e4572e', '#3f7fd6'];

/**
 * Een bureau met laptop, lamp, het gereedschap van het vak en op de voorkant het naambord.
 * Boeken op tafel zijn bestanden die nu open liggen.
 */
export function bureau(rol: string, aantalBoeken: number, actief: boolean, breed: number, bord: string): string {
  const uiterlijk = uiterlijkVan(rol);
  const { kleur } = uiterlijk;
  const half = breed / 2;
  const boeken = reeks(
    Math.min(aantalBoeken, 4),
    (i) => `<rect x="${-half + 10 + (i % 2) * 4}" y="${-107 - i * 13}" width="62" height="13"
    rx="2.5" fill="${BOEKKLEUREN[i]}" stroke="#2a211a" stroke-opacity="0.3" stroke-width="2"/>`,
  );
  return `<ellipse cy="4" rx="${half + 12}" ry="12" fill="#2a1a08" opacity="0.2"/>
    <rect x="${-half}" y="-94" width="${breed}" height="98" rx="6" fill="${kleur}"/>
    <rect x="${-half - 8}" y="-96" width="${breed + 16}" height="16" rx="5" fill="#c08a55"/>
      <g${aantalBoeken ? ' class="gloeit"' : ''}>${boeken}</g>
    <path d="M-36-96 L-40-138 H40 L36-96Z" fill="#3d4654"/><circle class="scherm${actief ? ' aan' : ''}" cy="-116" r="6"
      fill="${actief ? '#7dffb0' : '#8c95a8'}"/>
    ${plaats(voorwerpVan(uiterlijk), half - 50, -112, 0, 0.9)}
    <path d="M${half - 8}-96 V-134 l-16-22" fill="none" stroke="#3d4654" stroke-width="5"/><path d="M${half - 40}-152 l24-16 8 20Z"
      fill="${kleur}"/>${bord}`;
}

/** De lange keurtafel, voor alle keurmeesters samen. */
export const keurtafel = (breed: number) => `<ellipse cy="6" rx="${breed / 2 + 10}" ry="14" fill="#2a1a08" opacity="0.2"/>
  <rect x="${-breed / 2}" y="-96" width="${breed}" height="100" rx="6" fill="#1f5c46"/>
  <rect x="${-breed / 2 - 8}" y="-100" width="${breed + 16}" height="18" rx="5" fill="#e9e2d0"/>`;

/** De plek van één keurmeester aan die tafel: papieren, een stempel en het naambord. */
export const keurplek = (
  breed: number,
  bord: string,
) => `<rect x="${-breed / 2}" y="-160" width="${breed}" height="160" fill="transparent"/>
  <rect x="-34" y="-108" width="44" height="12" rx="2" fill="#ffffff" stroke="#8fa3c7" stroke-width="2"/>
  <path d="M-26-102 h24" stroke="#8fa3c7" stroke-width="2.5"/>
  <path d="M${breed / 2 - 48}-98 h26 v-10 h-9 v-14 h-8 v14 h-9Z" fill="#b3260a"/>${bord}`;

/** Een smalle lessenaar met notities, voor wie bij het bord staat. */
export const lessenaar = (breed: number, bord: string) => `<ellipse cy="4" rx="70" ry="10" fill="#2a1a08" opacity="0.2"/>
  <path d="M-44-94 H44 L34 4 H-34Z" fill="#8a5d38"/><path d="M-58-104 H58 L50-86 H-50Z" fill="#c08a55"/>
  <rect x="-30" y="-112" width="60" height="12" rx="2" fill="#fffdf7" stroke="#8fa3c7" stroke-width="2"/>
  <rect x="${-breed / 2}" y="-120" width="${breed}" height="120" fill="transparent"/>${bord}`;

export const tafel = `<ellipse cy="6" rx="210" ry="30" fill="#0a1a40" opacity="0.35"/>
  <path d="M-90-40 V4 M90-40 V4" stroke="#5b3a22" stroke-width="16"/>
  <ellipse cy="-44" rx="210" ry="46" fill="#8a5d38"/><ellipse cy="-54" rx="210" ry="46" fill="#c08a55"/>
  <rect x="-94" y="-76" width="96" height="40" rx="3" fill="#fffdf7" transform="skewX(-20)"/>
  <path d="M-58-66 h62 M-60-56 h62 M-64-46 h50" stroke="#8fa3c7" stroke-width="3"/>
  ${plaats(kopje, 110, -50)}${plaats(kopje, -140, -48)}`;

export const bank = `<ellipse cy="4" rx="170" ry="14" fill="#2a1a08" opacity="0.18"/>
  <rect x="-156" y="-118" width="312" height="90" rx="26" fill="#003082"/>
  <path d="M-52-112 V-40 M52-112 V-40" stroke="#0b1b4d" stroke-width="3"/>`;
export const bankVoor = `<rect x="-150" y="-46" width="300" height="40" rx="14" fill="#1a4aa3"/>
  <rect x="-176" y="-84" width="44" height="84" rx="20" fill="#003082"/>
      <rect x="132" y="-84" width="44" height="84" rx="20" fill="#003082"/>
  <rect x="96" y="-92" width="44" height="42" rx="9" fill="#ffc917" transform="rotate(10 118 -70)"/>`;

export const koffiehoek = `<ellipse cy="2" rx="150" ry="12" fill="#2a1a08" opacity="0.18"/>
  <rect x="-140" y="-120" width="280" height="118" rx="8" fill="#ffc917" stroke="#d6a400" stroke-width="4"/>
  <path d="M-46-112 V-10 M46-112 V-10" stroke="#d6a400" stroke-width="4"/>
  <rect x="-152" y="-134" width="304" height="18" rx="6" fill="#8a5d38"/>
  <rect x="-116" y="-216" width="86" height="82" rx="8" fill="#3d4654"/>
      <rect x="-104" y="-204" width="62" height="20" rx="3" fill="#7dc4ff"/>
  <path d="M-84-176 v12 M-62-176 v12" stroke="#c9ccd6" stroke-width="6"/>
  <path class="stoom" d="M-73-226 q-10-12 0-24 q10-12 0-22" fill="none" stroke="#a8987f" stroke-width="5" stroke-linecap="round"/>
  ${plaats(kopje, 10, -138)}${plaats(kopje, 48, -138)}${plaats(kopje, 86, -138)}`;

/** De deur naar de hoofdversie. Werken twee agents in hetzelfde bestand, dan zit er een plank voor. */
export const deur = (geblokkeerd: boolean) => `<rect x="-72" y="-236" width="144" height="236" fill="#7a5433"/>
  <rect x="-60" y="-224" width="120" height="224" fill="#003082"/>
  <rect x="-42" y="-204" width="84" height="76" rx="6" fill="#bfe0f6"/><circle cx="40" cy="-96" r="8" fill="#ffc917"/>
  ${
    geblokkeerd
      ? `<path d="M-84-152 L84-108" stroke="#c08a55" stroke-width="28"/>
    <path d="M-84-86 L84-130" stroke="#a97a4c" stroke-width="28"/>`
      : ''
  }`;

export const stoel = `<path d="M-72 40 L-80 66 M72 40 L80 66" stroke="#7a5433" stroke-width="12" stroke-linecap="round"/>
  <path d="M-70 24 V-74 Q-70-124 0-124 T70-74 V24Z" fill="#e3ae00"/><rect x="-94" y="-40" width="40" height="92" rx="19" fill="#ffc917"/>
  <rect x="54" y="-40" width="40" height="92" rx="19" fill="#ffc917"/>
      <rect x="-62" y="-8" width="124" height="56" rx="16" fill="#ffd84d"/>
  <rect x="-34" y="-58" width="68" height="54" rx="12" fill="#003082" transform="rotate(-8)"/>`;
