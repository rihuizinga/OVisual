import * as THREE from 'three';
import { laatTekeningLos } from '../../licht/zuinig';
import { maakCanvas } from '../treinTextuur';
import type { Bouwer, Punt3 } from '../vorm/bouwer';
import { kleur } from '../vorm/bouwer';
import { WIT } from './onderdelen';

const [BREED, HOOG, RIJ] = [512, 1024, 64];
const BLAUW = '#12358f';
const LETTER = '"Atkinson Hyperlegible Next Variable", sans-serif';

/** Tekst bij knoppen, op volgorde van boven naar beneden op het blad: achtergrond, letters, woorden. */
const ETIKETTEN = {
  vrij: ['#1c7a3a', '#ffffff', 'Vrij'],
  bezet: ['#b3261e', '#ffffff', 'Bezet'],
  alarm: ['#b3261e', '#ffffff', 'Alarm'],
  slot: ['#12358f', '#ffffff', 'Slot'],
  deur: ['#12358f', '#ffffff', 'Deur'],
  noodrem: ['#b3261e', '#ffffff', 'Noodrem'],
  hamer: ['#b3261e', '#ffffff', 'Noodhamer'],
} as const;

type Stift = CanvasRenderingContext2D;

const lijn = (stift: Stift, ...punten: readonly (readonly [number, number])[]) => {
  stift.beginPath();
  punten.forEach(([x, y], i) => (i ? stift.lineTo(x, y) : stift.moveTo(x, y)));
  stift.stroke();
};
const druppel = (stift: Stift, x: number, y: number) => {
  stift.beginPath();
  stift.moveTo(x, y - 14);
  stift.quadraticCurveTo(x + 14, y + 6, x, y + 10);
  stift.quadraticCurveTo(x - 14, y + 6, x, y - 14);
  stift.fill();
};
/** Een open hand van opzij, met de palm omhoog. */
const hand = (stift: Stift) => lijn(stift, [22, 92], [46, 92], [58, 100], [92, 100], [106, 88]);

/** Eigen, eenvoudige pictogrammen op een vlak van 128 bij 128. */
const PICTOS = {
  zeep(stift) {
    hand(stift);
    stift.strokeRect(48, 18, 32, 20);
    druppel(stift, 64, 64);
  },
  kraan(stift) {
    hand(stift);
    lijn(stift, [28, 34], [74, 34], [74, 48]);
    lijn(stift, [44, 34], [44, 20]);
    druppel(stift, 74, 72);
  },
  droger(stift) {
    hand(stift);
    stift.strokeRect(38, 16, 52, 22);
    for (const x of [48, 64, 80]) lijn(stift, [x, 48], [x - 5, 58], [x + 5, 68], [x, 80]);
  },
  spoelen(stift) {
    lijn(stift, [30, 26], [30, 58], [96, 58], [82, 90], [50, 90], [42, 58]);
    lijn(stift, [52, 90], [48, 108], [84, 108], [80, 90]);
    druppel(stift, 68, 38);
  },
  afval(stift) {
    lijn(stift, [40, 48], [46, 106], [82, 106], [88, 48], [34, 48], [94, 48]);
    stift.fillRect(56, 18, 16, 16);
  },
  rolstoel(stift) {
    stift.beginPath();
    stift.arc(52, 22, 9, 0, 7);
    stift.fill();
    lijn(stift, [52, 38], [54, 66], [80, 66], [92, 94], [102, 90]);
    lijn(stift, [54, 50], [76, 50]);
    stift.beginPath();
    stift.arc(58, 82, 25, 0.2, 4.1);
    stift.stroke();
  },
} satisfies Record<string, (stift: Stift) => void>;

export type Picto = keyof typeof PICTOS;
const PICTONAMEN = Object.keys(PICTOS) as Picto[];
const VAK = 128;
const pictoplek = (nummer: number) => [BREED / 2 + (nummer % 2) * VAK, 256 + Math.floor(nummer / 2) * VAK] as const;
const TAFEREEL = { x: 0, y: 680, b: BREED, h: 200 };

/** Een rustig eigen tafereel voor op de wand: polder, dijk en een molen. */
function tekenTafereel(stift: Stift) {
  const { x, y, b, h } = TAFEREEL;
  stift.save();
  stift.translate(x, y);
  for (const [tint, top] of [['#c9d8df', 0], ['#a9c2cc', 96], ['#7fa3a6', 122], ['#4f7f86', 152], ['#2f5f73', 178]] as const) {
    stift.fillStyle = tint;
    stift.beginPath();
    stift.moveTo(0, top);
    if (top) for (let i = 0; i <= b; i += 16) stift.lineTo(i, top + Math.sin(i / 47 + top) * 6);
    stift.lineTo(b, top);
    stift.lineTo(b, h);
    stift.lineTo(0, h);
    stift.fill();
  }
  stift.fillStyle = stift.strokeStyle = '#2b4a57';
  stift.lineWidth = 4;
  stift.beginPath();
  stift.moveTo(372, 126);
  stift.lineTo(380, 74);
  stift.lineTo(400, 74);
  stift.lineTo(408, 126);
  stift.fill();
  for (const hoek of [0.5, 2.07, 3.64, 5.21]) lijn(stift, [390, 72], [390 + Math.cos(hoek) * 46, 72 + Math.sin(hoek) * 46]);
  stift.restore();
}

function tekenPictos(stift: Stift) {
  PICTONAMEN.forEach((naam, i) => {
    stift.save();
    stift.translate(...pictoplek(i));
    stift.fillStyle = BLAUW;
    stift.fillRect(0, 0, VAK, VAK);
    stift.fillStyle = stift.strokeStyle = '#ffffff';
    [stift.lineWidth, stift.lineJoin, stift.lineCap] = [7, 'round', 'round'];
    PICTOS[naam](stift);
    stift.restore();
  });
}

export type Etiket = keyof typeof ETIKETTEN;
const NAMEN = Object.keys(ETIKETTEN) as Etiket[];

/** Klein blad met tekst; linksonder is het wit voor alles zonder tekst. */
export function maakEtikettenblad(): THREE.Texture {
  const { canvas, stift } = maakCanvas(BREED, HOOG);
  stift.fillStyle = '#ffffff';
  stift.fillRect(0, 0, BREED, HOOG);
  stift.textAlign = 'center';
  stift.textBaseline = 'middle';
  NAMEN.forEach((naam, i) => {
    const [vlak, letters, tekst] = ETIKETTEN[naam];
    stift.fillStyle = vlak;
    stift.fillRect(0, i * RIJ, BREED / 2, RIJ);
    stift.fillStyle = letters;
    stift.font = `700 44px ${LETTER}`;
    stift.fillText(tekst, BREED / 4, i * RIJ + RIJ / 2 + 2, BREED / 2 - 20);
  });
  stift.fillStyle = BLAUW;
  stift.fillRect(BREED / 2, 0, BREED / 2, BREED / 2);
  stift.fillStyle = '#ffffff';
  stift.font = `700 130px ${LETTER}`;
  stift.fillText('WC', BREED * 0.75, BREED / 4 + 8);
  tekenPictos(stift);
  tekenTafereel(stift);
  const textuur = new THREE.CanvasTexture(canvas);
  textuur.colorSpace = THREE.SRGBColorSpace;
  textuur.anisotropy = 4;
  laatTekeningLos(textuur);
  return textuur;
}

const uitsnede = (x: number, y: number, b: number, h: number) =>
  [(x + 2) / BREED, 1 - (y + h - 2) / HOOG, (x + b - 2) / BREED, 1 - (y + 2) / HOOG] as const;

export interface Leesrichting {
  /** Leesrichting langs de trein op een zijwand. */
  langs?: 1 | -1;
  /** Leesrichting dwars op de trein op een dwarswand. */
  opzij?: 1 | -1;
}

function plak(
  uit: Bouwer, vak: ReturnType<typeof uitsnede>, [x, y, z]: Punt3, [breed, hoog]: readonly [number, number],
  richting: Leesrichting, helder = 1,
) {
  uit.uitsnede = vak;
  const [dx, dz, h] = [((richting.langs ?? 0) * breed) / 2, ((richting.opzij ?? 0) * breed) / 2, hoog / 2];
  uit.vlak([x - dx, y - h, z - dz], [x + dx, y - h, z + dz], [x + dx, y + h, z + dz], [x - dx, y + h, z - dz], kleur('#ffffff', helder));
  uit.uitsnede = WIT;
}

/** Vierkant bord met "WC" op de deur, te lezen vanuit de gang. */
export const plakToiletbord = (uit: Bouwer, punt: Punt3, maat: number) =>
  plak(uit, uitsnede(BREED / 2, 0, BREED / 2, BREED / 2), punt, [maat, maat], { langs: -1 });

export const plakPicto = (uit: Bouwer, naam: Picto, punt: Punt3, maat: number, richting: Leesrichting) =>
  plak(uit, uitsnede(...pictoplek(PICTONAMEN.indexOf(naam)), VAK, VAK), punt, [maat, maat], richting);

export const plakTafereel = (uit: Bouwer, punt: Punt3, breed: number, richting: Leesrichting) =>
  plak(uit, uitsnede(TAFEREEL.x, TAFEREEL.y, TAFEREEL.b, TAFEREEL.h), punt, [breed, (breed * TAFEREEL.h) / TAFEREEL.b], richting);

/** Plakt een etiket met tekst op een wand. */
export const plakEtiket = (uit: Bouwer, naam: Etiket, punt: Punt3, breed: number, richting: Leesrichting, helder = 1) =>
  plak(uit, uitsnede(0, NAMEN.indexOf(naam) * RIJ, BREED / 2, RIJ), punt, [breed, breed / 4], richting, helder);
