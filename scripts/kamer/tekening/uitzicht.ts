import type { Indeling } from '../logica/indeling.ts';
import { reeks } from './maten.ts';

/** Dubbeldekker die langs het raam rijdt. */
const trein = `<g class="trein">
  <path d="M300 78 H1100 V206 H240 Q196 206 206 166 Q222 100 300 78Z" fill="#ffc917"/>
  <path d="M430 104 H1100 V142 H400Z M360 160 H1100 V192 H346Z" fill="#003082"/>
  <path d="M286 98 H338 L322 146 H238 Q250 112 286 98Z" fill="#1d2a3a"/>
  ${reeks(
    9,
    (i) => `<rect x="${446 + i * 74}" y="110" width="58" height="26" rx="5" fill="#fff0c9"/>
    <rect x="${386 + i * 78}" y="164" width="60" height="23" rx="5" fill="#fff0c9"/>`,
  )}
  <circle cx="232" cy="180" r="9" fill="#ffffff"/><rect x="210" y="204" width="890" height="10" fill="#3b4152"/></g>`;

const wolk = (x: number, y: number) => `<g class="wolk" fill="#ffffff" opacity="0.8">
  <ellipse cx="${x}" cy="${y}" rx="60" ry="16"/><ellipse cx="${x - 14}" cy="${y - 14}" rx="28" ry="16"/></g>`;

/** Lucht, heuvels, trein en perron achter glas. De kleuren volgen de klok (zie `stijl.css`). */
export function tekenUitzicht({ breedte, raam }: Indeling): string {
  const ramen = Math.round(breedte / 270);
  const heuvels = `M0 160 Q${breedte / 6} 90 ${breedte / 3} 150 T${(breedte * 2) / 3} 136 T${breedte} 146 V250 H0Z`;
  return `<g class="uitzicht">
    <g transform="translate(0 ${Math.min(0, raam - 244)})">
    <rect class="lucht" width="${breedte}" height="250" fill="#bfe0f6"/>
    <g class="sterren" fill="#fff" opacity="0">
      ${reeks(ramen * 4, (i) => `<circle cx="${(i * 137) % breedte}" cy="${28 + ((i * 53) % 90)}" r="2.6"/>`)}</g>
    ${wolk(220, 62)}${wolk(breedte - 300, 50)}
    <path class="heuvels" d="${heuvels}" fill="#8cc79b"/>${trein}
    <rect y="214" width="${breedte}" height="60" fill="#b9bcc6"/><rect y="214" width="${breedte}" height="6" fill="#ffffff"/></g>
    ${reeks(ramen + 1, (i) => `<rect x="${(i * breedte) / ramen - 7}" width="14" height="${raam}" fill="#3d4654"/>`)}
    <rect width="${breedte}" height="14" fill="#3d4654"/><rect y="${raam - 6}" width="${breedte}" height="18" fill="#8a5d38"/></g>`;
}

function parket(breedte: number, vloer: number, einde: number): string {
  return reeks(Math.ceil((einde - vloer) / 92), (rij) => {
    const y = vloer + rij * 92;
    const diep = Math.min(46, einde - y);
    return reeks(Math.ceil(breedte / 80), (i) => `M${i * 80} ${y} l40 ${diep} l40 ${-diep}`);
  });
}

function wandEnVloer(breedte: number, wand: number, vloer: number, einde: number): string {
  return `<rect y="${wand}" width="${breedte}" height="${vloer - wand}" fill="#f1dfc5"/>
    <path d="${reeks(Math.ceil(breedte / 62), (i) => `M${i * 62} ${wand} V${vloer}`)}" stroke="#e6d1b1" stroke-width="3"/>
    <rect y="${vloer - 20}" width="${breedte}" height="20" fill="#8a5d38"/>
    <rect y="${vloer}" width="${breedte}" height="${einde - vloer}" fill="#d9a56d"/>
    <path d="${parket(breedte, vloer, einde)}" fill="none" stroke="#c9935a" stroke-width="3"/>`;
}

function tekenTrap({ trap }: Indeling): string {
  if (!trap) return '';
  const { x, boven, onder } = trap;
  return `<rect x="${x - 62}" y="${boven - 16}" width="124" height="64" rx="8" fill="#3a2a1c"/>
    <path d="M${x - 44} ${boven - 40} V${onder} M${x + 44} ${boven - 40} V${onder}"
      stroke="#003082" stroke-width="12" stroke-linecap="round"/>
    <path d="${reeks(Math.floor((onder - boven) / 46), (i) => `M${x - 44} ${boven + 20 + i * 46} h88`)}"
      stroke="#ffc917" stroke-width="10"/>`;
}

export function tekenRuimte(indeling: Indeling): string {
  const { breedte, verdiepingen, kleed } = indeling;
  const balk =
    verdiepingen.length > 1
      ? `<rect y="${verdiepingen[0]!.einde}" width="${breedte}" height="40" fill="#5b3a22"/>
    <rect y="${verdiepingen[0]!.einde}" width="${breedte}" height="10" fill="#7a5433"/>`
      : '';
  return `${verdiepingen.map(({ wand, vloer, einde }) => wandEnVloer(breedte, wand, vloer, einde)).join('')}${balk}
    <ellipse cx="${kleed.x}" cy="${kleed.y}" rx="${kleed.rx}" ry="${kleed.ry}" fill="#003082"/>
    <ellipse cx="${kleed.x}" cy="${kleed.y}" rx="${kleed.rx - 34}" ry="${kleed.ry - 24}" fill="none" stroke="#ffc917" stroke-width="12"/>
    ${tekenTrap(indeling)}`;
}
