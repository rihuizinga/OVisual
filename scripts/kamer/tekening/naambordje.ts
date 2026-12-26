import type { Houding, Werkstand } from '../logica/status.ts';
import { tekst } from './maten.ts';
import { naambord } from './rollen.ts';

const ELDERS: Partial<Record<Houding, string>> = {
  wacht: 'Zit op de bank',
  koffie: 'Klaar, drinkt koffie',
  overlegt: 'Aan de grote tafel',
  bewaart: 'Bij de kast',
};
const breedte = (naam: string, status: string, maat: number) =>
  Math.max(naam.length * maat * 0.55, status.length * maat * 0.51) + maat * 0.8;

function bordje(naam: string, status: string, maat: number, breed: number, grijs: boolean): string {
  const [vlak, inkt] = grijs ? ['#e9e4db', '#4a4f5c'] : ['#ffffff', '#0b1b4d'];
  const passendeMaat = (zin: string, letterbreedte: number) => Math.min(maat * 0.96, (breed - maat * 0.5) / (zin.length * letterbreedte));
  const midden = `text-anchor="middle" fill="${inkt}"`;
  return `<rect x="${-breed / 2}" y="0" width="${breed}" height="${maat * 2.35}" rx="${maat * 0.35}" fill="${vlak}"
      stroke="#003082" stroke-width="2.5"/>
    ${tekst(naam, 0, maat, passendeMaat(naam, 0.57), `${midden} font-weight="700"`)}
    ${tekst(status, 0, maat * 2, passendeMaat(status, 0.52), midden)}`;
}

/** Bordje boven het hoofd, voor wie niet aan het eigen bureau zit. */
export function naambordje({ rol, zin, houding }: Werkstand, maat: number, thuis: boolean): string {
  const [naam, status] = [naambord(rol), zin];
  return `<g class="naambordje" ${thuis ? 'visibility="hidden"' : ''} transform="translate(0 ${-212 - maat * 2.35})">
    ${bordje(naam, status, maat, breedte(naam, status, maat), houding === 'onbekend')}</g>`;
}

/** Het naambord op het bureau. Zo horen persoon, bureau en naam zichtbaar bij elkaar, ook als de stoel leeg is. */
export function bureaubord(rol: string, stand: Werkstand | undefined, maat: number, breed: number): string {
  const zin = stand ? (ELDERS[stand.houding] ?? stand.zin) : 'Nog niet begonnen';
  const naam = naambord(rol);
  return `<g transform="translate(0 -78)">${bordje(naam, zin, maat, breed, !stand || stand.houding === 'onbekend')}</g>`;
}
