import type { Houding } from '../logica/status.ts';
import { type Uiterlijk, uiterlijkVan } from './rollen.ts';

/** Een figuur van 190 hoog; (0, 0) ligt tussen de voeten. */
const LIJN = 'stroke="#2a211a" stroke-opacity="0.35" stroke-width="2.5" stroke-linejoin="round"';

const KAPSELS: Record<Uiterlijk['kapsel'], (kleur: string) => string> = {
  kort: (k) => `<path d="M-32-156 Q-34-192 0-192 T32-156 Q22-174 0-174 T-32-156Z" fill="${k}"/>`,
  lang: (k) => `<path d="M-34-120 Q-42-194 0-194 T34-120 Q24-130 27-160 Q10-176-12-172 Q-28-166-27-150 Q-24-130-34-120Z" fill="${k}"/>`,
  knot: (k) => `<circle cy="-196" r="14" fill="${k}"/><path d="M-32-154 Q-36-190 0-190 T32-154 Q18-176 0-174 T-32-154Z" fill="${k}"/>`,
  krul: (k) =>
    [
      [-26, -168],
      [-16, -184],
      [2, -190],
      [19, -183],
      [28, -167],
    ]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="${k}"/>`)
      .join(''),
  kaal: (k) => `<path d="M-31-150 Q-34-166-28-170 L-26-152Z M31-150 Q34-166 28-170 L26-152Z" fill="${k}"/>
    <path d="M-18-134 Q0-118 18-134 L14-124 Q0-114-14-124Z" fill="${k}"/>`,
};

const HOOFDDEKSELS: Record<NonNullable<Uiterlijk['hoofddeksel']>, string> = {
  pet:
    '<path d="M-34-168 Q-34-200 0-200 T34-168Z" fill="#003082"/><rect x="-36" y="-174" width="72" height="9" rx="4" fill="#ffc917"/>' +
    '<path d="M-26-166 Q0-154 26-166Z" fill="#0b1b4d"/>',
  helm: `<path d="M-36-166 Q-36-204 0-204 T36-166Z" fill="#ffffff" stroke="#c9ccd6" stroke-width="2.5"/>
    <rect x="-42" y="-170" width="84" height="8" rx="4" fill="#ffffff" stroke="#c9ccd6" stroke-width="2"/>`,
  baret: '<path d="M-38-172 Q-34-202 6-200 Q42-196 32-172Z" fill="#b8323f"/><circle cx="2" cy="-202" r="4" fill="#b8323f"/>',
  koptelefoon:
    '<path d="M-33-154 Q-36-198 0-198 T33-154" fill="none" stroke="#20242e" stroke-width="7"/>' +
    `<rect x="-42" y="-166" width="14" height="26" rx="7" fill="#e4572e"/>
    <rect x="28" y="-166" width="14" height="26" rx="7" fill="#e4572e"/>`,
  doek: '<path d="M-33-162 Q-32-198 0-198 T33-162 Q0-178-33-162Z" fill="#ffd84d"/><path d="M30-166 l18-6 -8 14Z" fill="#ffd84d"/>',
  fietshelm: `<path d="M-36-166 Q-36-206 0-206 T36-166Z" fill="#2c6fb5"/>
    <path d="M-18-172 Q-16-194-6-202 M0-172 V-204 M18-172 Q16-194 6-202" fill="none" stroke="#ffffff" stroke-width="5"/>`,
  zonnehoed: `<ellipse cy="-168" rx="52" ry="9" fill="#e6c777" stroke="#a9853b" stroke-width="2"/>
    <path d="M-28-170 Q-28-204 0-204 T28-170Z" fill="#f0d68c"/><path d="M-28-174 h56" stroke="#7fa32b" stroke-width="7"/>`,
  vliegbril:
    `<rect x="-34" y="-184" width="68" height="8" fill="#5b3a22"/>
    <circle cx="-13" cy="-180" r="12" fill="#bfe0f6" stroke="#5b3a22" stroke-width="4"/>` +
    '<circle cx="13" cy="-180" r="12" fill="#bfe0f6" stroke="#5b3a22" stroke-width="4"/>',
};

const EXTRAS: Record<NonNullable<Uiterlijk['extra']>, string> = {
  bril: `<g fill="none" stroke="#20242e" stroke-width="3"><circle cx="-11" cy="-151" r="9"/><circle cx="11" cy="-151" r="9"/>
    <path d="M-2-151 H2"/></g>`,
  hesje: `<path d="M-26-124 L-14-60 M26-124 L14-60" stroke="#fff27a" stroke-width="9"/>
    <rect x="-34" y="-86" width="68" height="9" fill="#f2f4f8"/>`,
  schort: `<path d="M-20-108 H20 V-58 H-20Z" fill="#ffffff" fill-opacity="0.85"/>
    <path d="M-20-108 L-14-124 M20-108 L14-124" stroke="#ffffff" stroke-width="4"/>`,
  jas: `<path d="M-34-52 V-108 Q-34-126-16-126 L-6-84 L-12-49 Q-26-48-34-52Z M34-52 V-108 Q34-126 16-126 L6-84 L12-49 Q26-48 34-52Z"
    fill="#ffffff" stroke="#9aa5bf" stroke-width="2"/><path d="M-28-74 h12 M16-74 h12" stroke="#9aa5bf" stroke-width="2.5"/>`,
  das: '<path d="M0-124 L-6-116 L0-80 L6-116Z" fill="#ffc917"/>',
};

/** Klein voorwerp dat bij het vak hoort; ligt ook op het bureau. */
export const GEREEDSCHAP: Record<Uiterlijk['gereedschap'], string> = {
  rol: `<rect x="-22" y="-7" width="44" height="14" rx="7" fill="#fdfaf0" stroke="#8fa3c7" stroke-width="2.5"/>
    <path d="M-10-7 V7" stroke="#003082" stroke-width="4"/>`,
  bol: '<circle r="16" fill="#58a9d6"/><path d="M-12-8 Q-2-14 4-6 T-4 6 Q-12 4-12-8 M6 4 q8-2 8 4 l-6 6Z" fill="#6bbf73"/>',
  kompas: `<circle r="15" fill="#fffdf7" stroke="#8a5d38" stroke-width="4"/><path d="M0-10 L4 0 H-4Z" fill="#e4572e"/>
    <path d="M0 10 L4 0 H-4Z" fill="#3d4654"/>`,
  meetlint: `<circle r="13" fill="#ffc917" stroke="#7a5b00" stroke-width="2.5"/>
    <path d="M12 6 H34" stroke="#ffd84d" stroke-width="7"/><path d="M18 4 v4 M24 4 v4 M30 4 v4" stroke="#7a5b00" stroke-width="2"/>`,
  sleutel: `<path d="M-20 12 L6-8" stroke="#8c95a8" stroke-width="8" stroke-linecap="round"/>
    <path d="M2-6 a11 11 0 1 1 10 8 l-4-6 5-6" fill="#8c95a8"/>`,
  troffel:
    '<path d="M-22 6 L0 0 L-6 14Z" fill="#aab2c2"/><path d="M0 0 L20-8" stroke="#8a5d38" stroke-width="8" stroke-linecap="round"/>',
  koffer: `<rect x="-17" y="-10" width="34" height="24" rx="4" fill="#8a5d38"/>
    <path d="M-7-10 v-7 h14 v7" fill="none" stroke="#5b3a22" stroke-width="4"/>`,
  ballon: `<path d="M-18-12 h36 v20 h-20 l-9 9 v-9 h-7Z" fill="#ffffff" stroke="#d2477f" stroke-width="3"/>
    <path d="M-9-2 h18" stroke="#d2477f" stroke-width="3" stroke-dasharray="4 4"/>`,
  noot: `<path d="M-6 10 V-14 L12-18 V6" fill="none" stroke="#20242e" stroke-width="4"/><ellipse cx="-10" cy="11" rx="7" ry="5"/>
    <ellipse cx="8" cy="7" rx="7" ry="5"/>`,
  hamer: `<path d="M0 16 V-8" stroke="#8a5d38" stroke-width="7" stroke-linecap="round"/>
    <rect x="-15" y="-18" width="30" height="12" rx="3" fill="#6d7688"/>`,
  bezem: '<path d="M0-40 V6" stroke="#8a5d38" stroke-width="6"/><path d="M-14 6 H14 L18 24 H-18Z" fill="#e6b84a"/>',
  huisje: `<path d="M-15 14 V-4 L0-18 L15-4 V14Z" fill="#fffdf7" stroke="#5b3a22" stroke-width="2"/>
    <path d="M-19-2 L0-20 L19-2" fill="none" stroke="#c2452d" stroke-width="6" stroke-linejoin="round"/><path d="M-4 14 V3 h8 v11Z"
      fill="#003082"/>`,
  toren: `<path d="M-14 16 V-6 h28 V16Z" fill="#2456c4"/><path d="M-6-6 V-18 L0-28 L6-18 V-6Z" fill="#fffdf7" stroke="#2456c4"
      stroke-width="2.5"/>
    <path d="M-9 2 h5 v6 h-5Z M4 2 h5 v6 h-5Z" fill="#fffdf7"/>`,
  bus: `<rect x="-24" y="-16" width="48" height="26" rx="5" fill="#d6246e"/>
      <path d="M-20-11 h10 v9 h-10Z M-7-11 h10 v9 h-10Z M6-11 h14 v9 h-14Z"
      fill="#dff1fb"/><g fill="#20242e"><circle cx="-13" cy="11" r="6"/><circle cx="13" cy="11" r="6"/></g>`,
  potlood:
    '<path d="M-20 10 L10-14 L18-5 L-12 19 L-24 20Z" fill="#ffc917" stroke="#7a5b00" stroke-width="2"/><path d="M-24 20 l3-7 5 6Z"/>',
  mandje: `<path d="M-19-4 H19 L14 16 H-14Z" fill="#2c6fb5"/><path d="M-13-4 Q0-30 13-4" fill="none" stroke="#20242e" stroke-width="4"/>
    <path d="M-7 0 V12 M0 0 V12 M7 0 V12" stroke="#ffffff" stroke-width="2.5"/>`,
  fiets: `<g fill="none" stroke="#20242e" stroke-width="3"><circle cx="-17" cy="6" r="11"/><circle cx="17" cy="6" r="11"/></g>
    <path d="M-17 6 L-7-10 H11 L0 6 H-17 M0 6 L-7-10 L-9-16 M17 6 L11-10 L9-18 H16" fill="none" stroke="#e8663c" stroke-width="3.5"/>`,
  brief: `<rect x="-19" y="-13" width="38" height="26" rx="2" fill="#fffdf7" stroke="#003082" stroke-width="3"/>
    <path d="M-18-11 L0 3 L18-11" fill="none" stroke="#003082" stroke-width="3"/>`,
  klembord: `<rect x="-15" y="-19" width="30" height="38" rx="3" fill="#8a5d38"/>
    <rect x="-11" y="-13" width="22" height="28" fill="#fff"/><rect x="-7" y="-22" width="14" height="8" rx="2" fill="#8c95a8"/>`,
  tas: '<path d="M-14-8 H14 V14 H-14Z" fill="#5b7a3a"/><path d="M-8-8 q8-14 16 0" fill="none" stroke="#3d5226" stroke-width="4"/>',
};

const boek =
  `<g class="boekje">
    <path d="M-28-14 Q-14-22 0-14 Q14-22 28-14 V14 Q14 6 0 14 Q-14 6-28 14Z" fill="#fffdf7" stroke="#003082" stroke-width="4"/>` +
  '<path d="M0-14 V14 M-20-6 h12 M-20 0 h12 M8-6 h12 M8 0 h12" stroke="#8fa3c7" stroke-width="2.5"/></g>';
const kopje =
  `<path d="M-10-10 H10 L8 10 H-8Z" fill="#fff" stroke="#c9b79c" stroke-width="2.5"/>
    <path d="M10-5 q9 5 0 10" fill="none" stroke="#c9b79c" stroke-width="3"/>` +
  '<path class="damp" d="M-3-16 q-5-7 0-13 M4-16 q-5-7 0-13" fill="none" stroke="#a8987f" stroke-width="2.5" stroke-linecap="round"/>';
const meter =
  `<rect x="-18" y="-22" width="36" height="42" rx="6" fill="#ffc917" stroke="#7a5b00" stroke-width="2.5"/>
    <rect x="-12" y="-16" width="24" height="16" rx="2" fill="#12331f"/>` +
  `<path class="golf" d="M-10-8 h5 l3-6 l4 10 l3-4 h5" fill="none" stroke="#5dff9b" stroke-width="2.5"/>
    <circle cx="-7" cy="10" r="4" fill="#e4572e"/><circle cx="7" cy="10" r="4" fill="#003082"/>`;
const vergrootglas = `<circle r="14" fill="#dff1fb" fill-opacity="0.8" stroke="#3d4654" stroke-width="5"/>
    <path d="M10 10 L24 24" stroke="#8a5d38" stroke-width="7" stroke-linecap="round"/>`;
const lijst = `<rect x="-26" y="-18" width="52" height="36" rx="3" fill="#1d2a3a" stroke="#c9ccd6" stroke-width="4"/>
    <path d="M-20 12 L-6-4 L4 6 L12-2 L20 12Z" fill="#6bbf73"/><circle cx="12" cy="-9" r="5" fill="#ffd84d"/>`;

type Punt = [number, number];
const arm = (kant: -1 | 1, hand: Punt, kleur: string, huid: string) => `<g class="${kant < 0 ? 'arm links' : 'arm rechts'}">
  <path d="M${kant * 29}-112 Q${kant * 46}-90 ${hand[0]} ${hand[1]}" fill="none"
      stroke="${kleur}" stroke-width="17" stroke-linecap="round"/>
  <circle cx="${hand[0]}" cy="${hand[1]}" r="9" fill="${huid}"/></g>`;

/** Waar de handen zijn en wat ze vasthouden. */
function handen(houding: Houding, { gereedschap }: Uiterlijk): { links: Punt; rechts: Punt; vast: string } {
  const bij = (tekening: string, x: number, y: number) => `<g transform="translate(${x} ${y})">${tekening}</g>`;
  switch (houding) {
    case 'leest':
      return { links: [-26, -84], rechts: [26, -84], vast: bij(boek, 0, -92) };
    case 'bewaart':
      return {
        links: [-26, -84],
        rechts: [26, -84],
        vast: bij(
          `<rect x="-22" y="-15" width="44" height="30" rx="3" fill="#ffc917" stroke="#7a5b00" stroke-width="2.5"/>
      <path d="M-14-15 V15" stroke="#7a5b00" stroke-width="3"/>`,
          0,
          -94,
        ),
      };
    case 'zoekt':
      return { links: [-30, -76], rechts: [40, -112], vast: bij(vergrootglas, 44, -128) };
    case 'toetst':
      return { links: [-22, -78], rechts: [22, -78], vast: bij(meter, 0, -92) };
    case 'bekijkt':
      return { links: [-28, -84], rechts: [28, -84], vast: bij(lijst, 0, -94) };
    case 'koffie':
      return { links: [-38, -66], rechts: [24, -98], vast: bij(kopje, 24, -108) };
    case 'sleutelt':
      return { links: [-26, -78], rechts: [40, -104], vast: bij(GEREEDSCHAP.sleutel, 46, -118) };
    case 'overlegt':
      return { links: [-26, -80], rechts: [44, -124], vast: '' };
    case 'typt':
      return { links: [-17, -80], rechts: [17, -80], vast: '' };
    default:
      return { links: [-38, -62], rechts: [38, -62], vast: bij(GEREEDSCHAP[gereedschap], 42, -56) };
  }
}

const benen = (broek: string, zit: boolean) =>
  zit
    ? `<path d="M-15-60 V-40 H-20 V-8 M15-60 V-40 H20 V-8" fill="none" stroke="${broek}" stroke-width="20" stroke-linejoin="round"/>
     <path d="M-32-3 h22 M10-3 h22" stroke="#20242e" stroke-width="10" stroke-linecap="round"/>`
    : `<g class="been links"><path d="M-14-62 V-8" stroke="${broek}" stroke-width="21"/>
      <path d="M-26-4 h20" stroke="#20242e" stroke-width="10" stroke-linecap="round"/></g>
     <g class="been rechts"><path d="M14-62 V-8" stroke="${broek}" stroke-width="21"/>
      <path d="M6-4 h20" stroke="#20242e" stroke-width="10" stroke-linecap="round"/></g>`;

export function tekenPoppetje(rol: string, houding: Houding, zit = false): string {
  const u = uiterlijkVan(rol);
  const { links, rechts, vast } = handen(houding, u);
  const mouw = u.extra === 'jas' || u.kleur === '#f4f6fb' ? '#dfe4ef' : u.kleur;
  const jas = u.kleur === '#f4f6fb' ? '<path d="M0-122 V-52" stroke="#c3cadb" stroke-width="3"/>' : '';
  return `<g class="poppetje ${houding}"${houding === 'onbekend' ? ' opacity="0.5" filter="url(#grijs)"' : ''}>
    <ellipse cx="0" cy="0" rx="40" ry="9" fill="#2a1a08" opacity="0.2"/>
    ${benen(u.broek, zit)}
    <g class="lijf">
      ${u.kapsel === 'lang' ? `<path d="M-33-112 Q-40-170 0-170 T33-112Z" fill="${u.haar}"/>` : ''}
      <path d="M-34-52 V-108 Q-34-126-16-126 H16 Q34-126 34-108 V-52 Q0-44-34-52Z" fill="${u.kleur}" ${LIJN}/>${jas}
      ${u.extra && u.extra !== 'bril' ? EXTRAS[u.extra] : ''}
      <rect x="-9" y="-134" width="18" height="14" fill="${u.huid}"/>
      <g class="hoofd"><circle cy="-154" r="30" fill="${u.huid}" ${LIJN}/>
        <g class="ogen"><circle cx="-11" cy="-151" r="3.6"/><circle cx="11" cy="-151" r="3.6"/></g>
        <path d="M-9-138 q9 8 18 0" fill="none" stroke="#7a3b22" stroke-width="3" stroke-linecap="round"/>
        ${KAPSELS[u.kapsel](u.haar)}${u.hoofddeksel ? HOOFDDEKSELS[u.hoofddeksel] : ''}${u.extra === 'bril' ? EXTRAS.bril : ''}</g>
      ${arm(-1, links, mouw, u.huid)}
      ${arm(1, rechts, mouw, u.huid)}
      <g class="vast">${vast}</g>
    </g></g>`;
}
