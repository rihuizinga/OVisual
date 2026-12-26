import { plaats, plant } from './figuren.ts';
import { BREEDTE, KAST_BOVEN, ONDERSCHRIFT, RAAM_ONDER, tekst, VLOER } from './maten.ts';

const reeks = (aantal: number, teken: (i: number) => string) => Array.from({ length: aantal }, (_, i) => teken(i)).join('');

/** Dubbeldekker die net voor het raam staat. */
const trein = `
  <path d="M300 118 H1100 V286 H240 Q196 286 206 236 Q222 140 300 118Z" fill="#ffc917"/>
  <path d="M430 150 H1100 V196 H400Z M360 222 H1100 V262 H346Z" fill="#003082"/>
  <path d="M286 142 H338 L322 206 H238 Q250 160 286 142Z" fill="#1d2a3a"/>
  ${reeks(9, (i) => `
    <rect x="${446 + i * 74}" y="157" width="58" height="31" rx="5" fill="#fff0c9"/>
    <rect x="${386 + i * 78}" y="228" width="60" height="28" rx="5" fill="#fff0c9"/>`)}
  <circle cx="232" cy="252" r="9" fill="#ffffff"/>
  <rect x="210" y="284" width="900" height="12" fill="#3b4152"/>`;

const uitzicht = `
  <rect width="${BREEDTE}" height="${RAAM_ONDER}" fill="#bfe0f6"/>
  <path d="M0 210 Q180 120 380 200 T760 180 T${BREEDTE} 190 V300 H0Z" fill="#8cc79b"/>
  ${trein}
  <rect y="296" width="${BREEDTE}" height="34" fill="#b9bcc6"/><rect y="296" width="${BREEDTE}" height="6" fill="#ffffff"/>
  ${reeks(5, (i) => `<rect x="${i * 270 - 7}" width="14" height="${RAAM_ONDER}" fill="#3d4654"/>`)}
  <rect width="${BREEDTE}" height="16" fill="#3d4654"/><rect y="${RAAM_ONDER - 4}" width="${BREEDTE}" height="20" fill="#8a5d38"/>`;

const wand = `
  <rect y="${RAAM_ONDER}" width="${BREEDTE}" height="${VLOER - RAAM_ONDER}" fill="#f1dfc5"/>
  ${reeks(18, (i) => `<path d="M${i * 62} ${RAAM_ONDER + 16} V${VLOER}" stroke="#dfc7a4" stroke-width="3"/>`)}
  <rect y="${VLOER - 24}" width="${BREEDTE}" height="24" fill="#8a5d38"/>`;

/** Visgraatparket met een rond kleed. */
const vloer = `
  <style>.parket { fill: none; stroke: #bd874f; stroke-width: 3px }</style>
  <rect y="${VLOER}" width="${BREEDTE}" height="${ONDERSCHRIFT - VLOER}" fill="#d9a56d"/>
  ${reeks(6, (rij) => reeks(14, (i) => `<path d="M${i * 80} ${VLOER + rij * 92} l40 46 l40 -46" class="parket"/>`))}
  <ellipse cx="540" cy="1270" rx="440" ry="190" fill="#003082"/>
  <ellipse cx="540" cy="1270" rx="404" ry="166" fill="none" stroke="#ffc917" stroke-width="12"/>`;

const hanglamp = (kleur: string, koord: number) => `
  <path d="M0 0 V${koord}" stroke="#3d4654" stroke-width="5"/>
  <path d="M-46 ${koord + 46} Q-42 ${koord} 0 ${koord} T46 ${koord + 46}Z" fill="${kleur}"/>
  <ellipse cx="0" cy="${koord + 46}" rx="46" ry="9" fill="#fff3c4"/>`;

const klok = `
  <circle r="50" fill="#003082"/><circle r="42" fill="#ffffff"/>
  ${reeks(12, (i) => `<path d="M0-38 V-30" stroke="#0b1b4d" stroke-width="5" transform="rotate(${i * 30})"/>`)}
  <path d="M0 0 L-16-16 M0 0 L20-22" stroke="#0b1b4d" stroke-width="6" stroke-linecap="round"/><circle r="5" fill="#e4572e"/>`;

const koffie = `
  <path d="M-24-34 H24 L18 6 H-18Z" fill="#ffffff" stroke="#c9b79c" stroke-width="3"/><path d="M-22-24 H22 L20-10 H-20Z" fill="#003082"/>
  <path d="M-9-44 q-8-12 0-22 M9-44 q-8-12 0-22" fill="none" stroke="#a8987f" stroke-width="4" stroke-linecap="round"/>`;

const boeken = `
  <rect x="-60" y="-18" width="120" height="18" rx="3" fill="#4fa678"/>
  <rect x="-50" y="-36" width="104" height="18" rx="3" fill="#ffc917"/>
  <rect x="-56" y="-54" width="96" height="18" rx="3" fill="#e4572e"/>`;

const stoel = `
  <path d="M-86 60 L-96 96 M86 60 L96 96" stroke="#7a5433" stroke-width="14" stroke-linecap="round"/>
  <path d="M-84 40 V-70 Q-84-130 0-130 T84-70 V40Z" fill="#e3ae00"/>
  <rect x="-112" y="-34" width="46" height="106" rx="22" fill="#ffc917"/>
  <rect x="66" y="-34" width="46" height="106" rx="22" fill="#ffc917"/>
  <rect x="-74" y="4" width="148" height="64" rx="18" fill="#ffd84d"/>
  <rect x="-40" y="-54" width="80" height="62" rx="14" fill="#003082" transform="rotate(-8)"/>`;

const tafel = `
  <path d="M0 0 V100 M-44 108 H44" stroke="#3d4654" stroke-width="12" stroke-linecap="round"/>
  <ellipse rx="100" ry="28" fill="#8a5d38"/><ellipse cy="-6" rx="100" ry="28" fill="#c08a55"/>
  ${plaats(koffie, -34, -12)}${plaats(boeken, 38, 0, 0, 0.7)}`;

/** Vertrekbord aan het plafond, met de titel en het oordeel. */
function vertrekbord(oordeel: string): string {
  return `
    <path d="M110 0 V46 M560 0 V46" stroke="#3d4654" stroke-width="8"/>
    <rect x="40" y="46" width="590" height="140" rx="10" fill="#003082" stroke="#ffffff" stroke-width="5"/>
    ${tekst('Huiskamer OVisual', 66, 106, 46, 'font-weight="700" fill="#ffffff"')}
    ${tekst(oordeel, 66, 160, 34, 'fill="#ffc917" font-weight="600"')}`;
}

export function tekenHuiskamer(oordeel: string): string {
  return `${uitzicht}${wand}${vloer}
    ${plaats(hanglamp('#e4572e', 90), 720, 0)}${plaats(hanglamp('#4fa678', 150), 830, 0)}
    ${plaats(klok, 980, 90)}${vertrekbord(oordeel)}
    ${plaats(plant, 150, KAST_BOVEN - 34, 0, 0.82)}${plaats(boeken, 330, KAST_BOVEN)}${plaats(koffie, 460, KAST_BOVEN - 6)}`;
}

/** Meubels op de vloer; die staan achter de rommel. */
export const meubels = `${plaats(tafel, 130, 1390)}${plaats(stoel, 930, 1410)}`;
