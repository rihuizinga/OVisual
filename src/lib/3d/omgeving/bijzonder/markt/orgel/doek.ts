import * as THREE from 'three';
import { FRONT, KAST, OPENING, TOP, VAK } from './maten';
import { blad, fruit, krul, rond, roos, VERF } from './sier';

type Stift = CanvasRenderingContext2D;
/** Stuk van het plaatje: links, boven, breed en hoog in beeldpunten. */
type Vak = readonly [x: number, y: number, breed: number, hoog: number];

export const DOEK = [1024, 512] as const;
/** De rechterhelft van het front; de linkerhelft is hetzelfde stuk in spiegelbeeld. */
export const DELEN = {
  front: [0, 0, 640, 512], naam: [640, 0, 384, 64], landschap: [640, 64, 384, 192], rozen: [640, 256, 384, 192], delft: [640, 448, 192, 64],
} as const satisfies Record<string, Vak>;

/** Zet de stift op meters: x vanaf het midden van het orgel, y vanaf de grond. */
function inMeters(stift: Stift) {
  const [, , breed, hoog] = DELEN.front;
  const [sx, sy] = [breed / FRONT, hoog / (TOP - KAST.onder)];
  stift.setTransform(sx, 0, 0, -sy, 0, hoog + KAST.onder * sy);
}

const KOEPELS = [[2.52, 0.42, 0.34, VERF.roze], [1.75, 0.42, 0.4, VERF.blauw], [0.98, 0.42, 0.46, VERF.lila]] as const;
/** Midden en straal van het ronde stuk bovenop. */
const ZON = [2.72, 0.46] as const;

/** Roomwit hout, met een golvende rand en de gaten waar je doorheen kijkt. */
function hout(stift: Stift) {
  stift.fillStyle = VERF.room;
  stift.fillRect(0, KAST.onder, 2.92, KAST.boven - KAST.onder + 0.02);
  for (let y = 0.88; y < 2.5; y += 0.24) rond(stift, 2.92, y, 0.14, VERF.room);
  stift.globalCompositeOperation = 'destination-out';
  const { van, tot, onder, boven } = VAK;
  const half = (tot - van) / 2;
  stift.fillRect(van, onder, tot - van, boven - 0.2 - onder);
  stift.beginPath();
  stift.ellipse(van + half, boven - 0.2, half, 0.2, 0, 0, 2 * Math.PI);
  stift.ellipse(0, OPENING.tot - 0.25, OPENING.half, 0.25, 0, 0, 2 * Math.PI);
  stift.fill();
  stift.fillRect(0, OPENING.van - 0.1, OPENING.half, OPENING.tot - 0.25 - OPENING.van + 0.1);
  stift.globalCompositeOperation = 'source-over';
}

/** Vleugel met krullen, en rozen onderaan. */
function vleugel(stift: Stift) {
  const [k, o, t, p] = [VERF.koraal, VERF.oranje, VERF.turkoois, VERF.paars];
  for (const [x, y, lang, hoek, kleur] of [
    [2.44, 2.02, 0.2, 1.9, VERF.groen], [2.84, 2.1, 0.2, 0.9, o], [2.86, 1.98, 0.17, 5.4, VERF.goud], [2.5, 1.74, 0.22, 3.9, p],
    [2.72, 1.6, 0.2, 5.2, VERF.groen], [2.48, 1.3, 0.2, 3.8, t], [2.62, 1.26, 0.16, 4.7, k], [2.92, 1.36, 0.18, 1.3, VERF.groen],
    [2.6, 1.06, 0.18, 1.7, VERF.goud], [2.8, 1.03, 0.16, 1.2, VERF.groen], [2.44, 2.36, 0.16, 4.4, VERF.goud],
  ] as const) blad(stift, x, y, lang, hoek, kleur);
  krul(stift, 2.63, 2.2, 0.2, k, 1, 0.4);
  krul(stift, 2.74, 1.83, 0.19, t, -1, 2);
  krul(stift, 2.58, 1.5, 0.2, o, 1, 3.4);
  krul(stift, 2.77, 1.22, 0.16, p, -1, 1);
  krul(stift, 2.52, 1.9, 0.09, VERF.goud, -1);
  krul(stift, 2.86, 2.36, 0.09, VERF.groen, 1);
  krul(stift, 2.88, 1.53, 0.09, VERF.goud, 1, 2);
  roos(stift, 2.48, 1.02, 0.1, VERF.rood);
  roos(stift, 2.68, 0.93, 0.12, k);
  roos(stift, 2.9, 0.97, 0.1, VERF.roze);
}

/** Zuiltjes naast de vakken, en krullen eromheen. */
function lijstwerk(stift: Stift) {
  for (const [x, kleur] of [[1.31, VERF.turkoois], [2.29, VERF.koraal]] as const) {
    stift.fillStyle = VERF.schaduw;
    stift.fillRect(x - 0.07, 0.98, 0.14, 1.36);
    stift.fillStyle = VERF.wit;
    stift.fillRect(x - 0.055, 0.98, 0.11, 1.36);
    stift.fillStyle = kleur;
    for (let y = 1.04; y < 2.3; y += 0.13) stift.fillRect(x - 0.055, y, 0.11, 0.035);
    for (const y of [0.98, 1.66, 2.3]) rond(stift, x, y, 0.075, VERF.goud);
  }
  stift.fillStyle = VERF.turkoois;
  stift.fillRect(1.4, 0.79, 0.82, 0.18);
  for (const [x, kant] of [[1.52, 1], [1.72, -1], [1.92, 1], [2.1, -1]] as const) krul(stift, x, 0.88, 0.075, VERF.goud, kant);
  for (const [x, kant] of [[1.5, 1], [2.1, -1]] as const) krul(stift, x, 2.3, 0.11, VERF.oranje, kant, 1.6);
  fruit(stift, 1.8, 2.37, 0.12);
  // Rand van de grote opening.
  krul(stift, 1.12, 2.24, 0.15, VERF.koraal, -1, 0.6);
  krul(stift, 0.86, 2.36, 0.1, VERF.turkoois, 1, 0.6);
  krul(stift, 1.19, 1.98, 0.08, VERF.goud, 1, 3);
}

/** Geschulpte koepels over de hele breedte, elk met een witte roos. */
function kroon(stift: Stift) {
  for (const [x, half, hoog, kleur] of KOEPELS) {
    for (const [rand, verf] of [[0, VERF.schaduw], [0.015, VERF.room], [0.055, VERF.koraal], [0.08, kleur]] as const) {
      stift.fillStyle = verf;
      stift.beginPath();
      stift.ellipse(x, KAST.boven, half - rand, hoog - rand, 0, 0, Math.PI);
      stift.fill();
    }
    stift.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    stift.lineWidth = 0.018;
    for (let i = 1; i < 8; i++) {
      const hoek = (i / 8) * Math.PI;
      stift.beginPath();
      stift.moveTo(x, KAST.boven);
      stift.lineTo(x + Math.cos(hoek) * (half - 0.09), KAST.boven + Math.sin(hoek) * (hoog - 0.09));
      stift.stroke();
    }
    roos(stift, x, KAST.boven + 0.12, 0.1, VERF.wit);
  }
  for (const x of [1.36, 2.14, 2.94]) krul(stift, x, 2.6, 0.09, VERF.goud, 1, 1.6);
}

/** Rond stuk in het midden, met een roset van goud en oranje in groen en rood. */
function zon(stift: Stift) {
  const [y, straal] = ZON;
  for (const [deel, kleur] of [[1, VERF.schaduw], [0.97, VERF.room], [0.86, VERF.rood], [0.72, VERF.groen]] as const) {
    rond(stift, 0, y, straal * deel, kleur);
  }
  for (let i = 0; i < 12; i++) {
    const hoek = (i / 12) * 2 * Math.PI;
    rond(stift, Math.cos(hoek) * straal * 0.44, y + Math.sin(hoek) * straal * 0.44, straal * 0.15, i % 2 ? VERF.goud : VERF.oranje);
  }
  rond(stift, 0, y, straal * 0.34, VERF.goud);
  rond(stift, 0, y, straal * 0.2, VERF.oranje);
  krul(stift, 0.5, 2.62, 0.12, VERF.oranje, 1, 2.4);
  stift.fillStyle = VERF.rood;
  stift.fillRect(0, KAST.boven - 0.06, 2.96, 0.08);
  for (let x = 0.05; x < 2.95; x += 0.13) rond(stift, x, KAST.boven - 0.02, 0.022, VERF.goud);
}

/** Begint opnieuw in beeldpunten, met de hoek van dit stuk als nulpunt. */
function inVak(stift: Stift, [x, y, breed, hoog]: Vak): readonly [breed: number, hoog: number] {
  stift.setTransform(1, 0, 0, 1, x, y);
  return [breed, hoog];
}

function bord(stift: Stift, vak: Vak, tekst: string, maat: number) {
  const [breed, hoog] = inVak(stift, vak);
  for (const [rand, kleur] of [[2, VERF.goud], [6, VERF.room], [11, VERF.rood]] as const) {
    stift.fillStyle = kleur;
    stift.beginPath();
    stift.ellipse(breed / 2, hoog / 2, breed / 2 - rand, hoog * 0.9 - rand, 0, 0, 2 * Math.PI);
    stift.rect(20 + rand, rand, breed - 40 - 2 * rand, hoog - 2 * rand);
    stift.fill();
  }
  stift.font = `bold ${maat}px Georgia, serif`;
  stift.textAlign = 'center';
  stift.textBaseline = 'middle';
  stift.fillStyle = VERF.nacht;
  stift.fillText(tekst, breed / 2 + 1.5, hoog / 2 + 3, breed - 60);
  stift.fillStyle = VERF.goud;
  stift.fillText(tekst, breed / 2, hoog / 2 + 1.5, breed - 60);
}

/** Molen, boerderij en water onder een lichte lucht, in een gouden lijst. */
function landschap(stift: Stift) {
  const [b, h] = inVak(stift, DELEN.landschap);
  const vlak = (kleur: string, punten: readonly (readonly [number, number])[]) => {
    stift.fillStyle = kleur;
    stift.beginPath();
    for (const [x, y] of punten) stift.lineTo(x * b, y * h);
    stift.fill();
  };
  vlak(VERF.goud, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  const lucht = stift.createLinearGradient(0, 0, 0, h * 0.6);
  lucht.addColorStop(0, '#8fb9d4');
  lucht.addColorStop(1, '#f3e4c2');
  stift.fillStyle = lucht;
  stift.fillRect(10, 10, b - 20, h - 20);
  vlak('#6f9448', [[0.026, 0.58], [0.4, 0.54], [0.974, 0.6], [0.974, 0.948], [0.026, 0.948]]);
  vlak('#7fa9bd', [[0.3, 0.6], [0.5, 0.6], [0.974, 0.8], [0.974, 0.948], [0.42, 0.948]]);
  vlak('#5d4636', [[0.2, 0.6], [0.225, 0.28], [0.275, 0.28], [0.3, 0.6]]);
  vlak('#a5583c', [[0.68, 0.6], [0.68, 0.48], [0.72, 0.36], [0.84, 0.36], [0.88, 0.48], [0.88, 0.62]]);
  vlak('#f0e2c4', [[0.68, 0.6], [0.68, 0.49], [0.88, 0.49], [0.88, 0.62]]);
  stift.strokeStyle = '#4a372c';
  stift.lineWidth = 5;
  for (const hoek of [0.5, 0.5 + Math.PI / 2]) {
    const [dx, dy] = [Math.cos(hoek) * 52, Math.sin(hoek) * 52];
    stift.beginPath();
    stift.moveTo(0.25 * b - dx, 0.3 * h - dy);
    stift.lineTo(0.25 * b + dx, 0.3 * h + dy);
    stift.stroke();
  }
}

function rozenpaneel(stift: Stift) {
  const [b, h] = inVak(stift, DELEN.rozen);
  stift.fillStyle = VERF.blauw;
  stift.fillRect(0, 0, b, h);
  stift.strokeStyle = VERF.wit;
  stift.lineWidth = 8;
  stift.strokeRect(10, 10, b - 20, h - 20);
  for (const [x, y, r] of [[0.5, 0.52, 44], [0.27, 0.62, 32], [0.73, 0.62, 32], [0.38, 0.28, 22], [0.62, 0.28, 22]] as const) {
    roos(stift, x * b, y * h, r, VERF.rood);
  }
  krul(stift, 0.11 * b, 0.45 * h, 24, VERF.goud, 1);
  krul(stift, 0.89 * b, 0.45 * h, 24, VERF.goud, -1, Math.PI);
}

/** Het tekenwerk in stukjes, zodat het beeld blijft lopen. */
const STAPPEN: readonly ((stift: Stift) => void)[] = [
  ...[hout, vleugel, lijstwerk, kroon, zon].map((teken) => (stift: Stift) => {
    inMeters(stift);
    teken(stift);
  }),
  (stift) => bord(stift, DELEN.naam, 'DE GROTE REESE', 36),
  (stift) => bord(stift, DELEN.delft, 'DELFT', 34),
  landschap, rozenpaneel,
];

/** Eén plaatje met al het schilderwerk van het orgel. */
export function maakDoek() {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = DOEK;
  const stift = canvas.getContext('2d');
  const beeld = new THREE.CanvasTexture(canvas);
  beeld.colorSpace = THREE.SRGBColorSpace;
  beeld.anisotropy = 4;
  return { beeld, stappen: stift ? STAPPEN.map((stap) => () => stap(stift)) : [] };
}
