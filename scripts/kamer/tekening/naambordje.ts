import type { Werkstand } from '../logica/status.ts';
import { passend, tekst } from './maten.ts';
import { naambord } from './rollen.ts';

/** Naam en status boven het hoofd. */
export function naambordje({ rol, zin, houding }: Werkstand, maat: number): string {
  const naam = passend(naambord(rol), maat * 11.4, maat);
  const status = passend(zin, maat * 10.2, maat);
  const breed = Math.max(naam.length * maat * 0.55, status.length * maat * 0.51) + maat * 0.8;
  const [vlak, inkt] = houding === 'onbekend' ? ['#e9e4db', '#4a4f5c'] : ['#ffffff', '#0b1b4d'];
  return `<g class="naambordje" transform="translate(0 ${-212 - maat * 2.35})">
    <rect x="${-breed / 2}" y="0" width="${breed}" height="${maat * 2.35}" rx="${maat * 0.4}" fill="${vlak}"
      stroke="#003082" stroke-width="2.5"/>
    ${tekst(naam, 0, maat, maat * 0.97, `text-anchor="middle" font-weight="700" fill="${inkt}"`)}
    ${tekst(status, 0, maat * 2, maat * 0.94, `text-anchor="middle" fill="${inkt}"`)}</g>`;
}
