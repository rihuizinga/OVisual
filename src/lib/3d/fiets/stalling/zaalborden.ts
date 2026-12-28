import { BORDLETTER } from '../../borden/tekenSpoorbord';
import { maakVel, tekst, type Bord, type Vak, type Vrij } from './borden';

/** NS-blauw van de nieuwe borden, het cijferscherm en de kleuren daarop; naar foto's. */
const [BLAUW, PAARS, WIT, SCHERM, GROEN, ROOD] = ['#0c1f9e', '#2c2f86', '#f2f4f8', '#0c0f14', '#35d07f', '#ff4a3d'];
const HOOG_PX = 2200;
/** Vanaf hier kleurt het aantal groen; daaronder waarschuwt het rood. */
const RUIM = 15;
const [RIJ_PX, PLAAT_PX] = [88, 60];

/** Waar je wat vindt op het vel. */
export const ZAALVAKKEN = {
  station: [0, 1180, 508, 84], coender: [516, 1180, 508, 84], pomp: [0, 1270, 336, 84], balie: [344, 1270, 336, 84],
  service: [688, 1270, 336, 84], groot: [0, 1360, 508, 84], huur: [516, 1360, 508, 84], centrum: [0, 1450, 508, 84],
  hand: [516, 1450, 508, 84], stap: [0, 1544, 220, 300], dagen: [230, 1544, 220, 300], rekken: [460, 1544, 220, 300],
  brommer: [690, 1544, 334, 110],
} as const satisfies Record<string, Vak>;

export type Pijl = 'links' | 'rechts';

/** Een rij in de zaal, zoals 12a-b: het nummer en de letters van de delen. Een rij die uit één stuk bestaat, heeft geen letters. */
export interface Rijbord {
  rij: string;
  delen: readonly string[];
}

export const rijvak = (i: number, pijl: Pijl): Vak => [pijl === 'links' ? 0 : 514, i * (RIJ_PX + 2), 510, RIJ_PX];
/** Klein bordje met alleen de naam van een deel, zoals 12a. */
export const plaatvak = (i: number): Vak => [(i % 8) * 128, 1856 + Math.floor(i / 8) * (PLAAT_PX + 2), 126, PLAAT_PX];

type Pen = CanvasRenderingContext2D;

function tekenPijl(pen: Pen, [x, y, , h]: Vak, breed: number, pijl: Pijl) {
  const [m, k] = [x + breed / 2, pijl === 'links' ? -1 : 1];
  pen.fillStyle = WIT;
  pen.fillRect(x, y, breed, h);
  pen.strokeStyle = BLAUW;
  pen.lineWidth = 8;
  pen.beginPath();
  pen.moveTo(m - 24 * k, y + h / 2);
  pen.lineTo(m + 22 * k, y + h / 2);
  pen.moveTo(m + 2 * k, y + h / 2 - 20);
  pen.lineTo(m + 22 * k, y + h / 2);
  pen.lineTo(m + 2 * k, y + h / 2 + 20);
  pen.stroke();
}

export function tekenRij(pen: Pen, vak: Vak, { rij, delen }: Rijbord, pijl: Pijl, vrij: Vrij) {
  const [x, y, b, h] = vak;
  pen.fillStyle = BLAUW;
  pen.fillRect(x, y, b, h);
  const links = pijl === 'links';
  tekenPijl(pen, [links ? x + 4 : x + b - 80, y + 6, 76, h - 12], 76, pijl);
  const van = x + (links ? 92 : 14);
  pen.textBaseline = 'middle';
  pen.textAlign = 'left';
  pen.fillStyle = WIT;
  pen.font = `600 30px ${BORDLETTER}`;
  pen.fillText('Rij', van, y + h * 0.56);
  pen.font = `700 58px ${BORDLETTER}`;
  pen.fillText(delen.length > 1 ? `${rij}${delen[0]}-${delen.at(-1)}` : rij, van + 46, y + h * 0.54, 172);
  for (const [i, naam, aantal] of [[0, 'Boven', vrij.boven], [1, 'Onder', vrij.onder]] as const) {
    const midden = y + 25 + i * 38;
    pen.textAlign = 'right';
    pen.fillStyle = WIT;
    pen.font = `600 22px ${BORDLETTER}`;
    pen.fillText(naam, van + 288, midden);
    pen.fillStyle = SCHERM;
    pen.fillRect(van + 298, midden - 17, 84, 34);
    pen.textAlign = 'center';
    pen.fillStyle = aantal < RUIM ? ROOD : GROEN;
    pen.font = `700 30px ${BORDLETTER}`;
    pen.fillText(aantal > 0 ? String(aantal) : 'VOL', van + 340, midden + 1);
  }
}

/** Een staand bord: een wit kader met een teken erin en twee regels eronder. */
function tekenStaand(pen: Pen, [x, y, b, h]: Vak, teken: string, regels: readonly string[]) {
  pen.fillStyle = PAARS;
  pen.fillRect(x, y, b, h);
  pen.strokeStyle = pen.fillStyle = WIT;
  pen.lineWidth = 5;
  pen.strokeRect(x + 34, y + 30, b - 68, 150);
  pen.textAlign = 'center';
  pen.font = `700 96px ${BORDLETTER}`;
  pen.fillText(teken, x + b / 2, y + 108, b - 84);
  pen.font = `600 23px ${BORDLETTER}`;
  regels.forEach((regel, i) => pen.fillText(regel, x + b / 2, y + 214 + i * 32, b - 16));
}

/** Bord met een pijl rechtdoor in een wit vlak rechts. */
function tekenDoor(pen: Pen, vak: Vak, regels: readonly string[]) {
  const [x, y, b, h] = vak;
  tekst(pen, vak, '', { vlak: BLAUW });
  pen.fillStyle = WIT;
  pen.fillRect(x + b - 76, y + 5, 71, h - 10);
  pen.textAlign = 'right';
  pen.font = `700 ${regels.length > 1 ? 32 : 44}px ${BORDLETTER}`;
  regels.forEach((regel, i) => pen.fillText(regel, x + b - 92, y + (h * (i + 0.5)) / regels.length + 2, b - 104));
  const [m, top] = [x + b - 40, y + h / 2 - 26];
  pen.strokeStyle = BLAUW;
  pen.lineWidth = 7;
  pen.beginPath();
  pen.moveTo(m, top + 54);
  pen.lineTo(m, top + 3);
  pen.moveTo(m - 20, top + 22);
  pen.lineTo(m, top + 2);
  pen.lineTo(m + 20, top + 22);
  pen.stroke();
}

const NAMEN: readonly [keyof typeof ZAALVAKKEN, string][] = [
  ['pomp', 'Fietspomp'], ['balie', 'Beheerder'], ['groot', 'Kratfiets en kinderzitje'], ['huur', 'OV-fiets'],
  ['service', 'Fiets & Service'], ['hand', 'Fiets aan de hand'],
];

function tekenVast(pen: Pen) {
  for (const [vak, woorden] of NAMEN) tekst(pen, ZAALVAKKEN[vak], woorden, { vlak: BLAUW });
  tekenDoor(pen, ZAALVAKKEN.station, ['Station']);
  tekenDoor(pen, ZAALVAKKEN.coender, ['Coenderstraat']);
  tekenDoor(pen, ZAALVAKKEN.centrum, ['Centrum']);
  tekenDoor(pen, ZAALVAKKEN.brommer, ['Fatbikes en', 'brommers naar', 'Stalling 2']);
  tekenStaand(pen, ZAALVAKKEN.stap, '!', ['Voorkom ongelukken', 'Stap van uw fiets']);
  tekenStaand(pen, ZAALVAKKEN.dagen, '14', ['Hier mag uw fiets', '14 dagen staan']);
  tekenStaand(pen, ZAALVAKKEN.rekken, '!', ['Alléén in rekken', 'Only in the racks']);
}

const optel = (alle: readonly Vrij[]): Vrij => (
  alle.reduce((a, b) => ({ boven: a.boven + b.boven, onder: a.onder + b.onder }), { boven: 0, onder: 0 }));

/** Borden van een grote zaal: per rij het aantal vrije plekken boven en onder. */
export function maakZaalborden(borden: readonly Bord[], rijen: readonly Rijbord[]) {
  const namen = rijen.flatMap(({ rij, delen }) => delen.map((deel) => rij + deel));
  return maakVel(HOOG_PX, borden, (pen) => {
    tekenVast(pen);
    namen.forEach((naam, i) => tekst(pen, plaatvak(i), naam, { vlak: BLAUW, maat: 0.7 }));
  }, (pen, vrij) => rijen.forEach((bord, i) => {
    const aantal = optel(bord.delen.map((deel) => vrij.get(bord.rij + deel) ?? { boven: 0, onder: 0 }));
    for (const pijl of ['links', 'rechts'] as const) tekenRij(pen, rijvak(i, pijl), bord, pijl, aantal);
  }));
}
