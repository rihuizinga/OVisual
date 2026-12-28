import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BORDLETTER } from '../../borden/tekenSpoorbord';
import { pompplek } from './schil';
import type { Gang, Maat } from './opstelling';
import { GANG_BREED_M, PAD_M, VOORZONE_M } from './opstelling';

const VEL_PX = 1024;
const [BLAUW, WIT, GROEN, ROOD] = ['#164a7d', '#edeff0', '#3ddc84', '#ff6a55'];

export type Vak = readonly [x: number, y: number, breed: number, hoog: number];

/** Alle opschriften op één vel, zodat alle borden samen één tekenopdracht zijn. */
const VAKKEN = {
  gevel: [0, 0, 1024, 112], hand: [0, 116, 508, 84], uitgang: [516, 116, 508, 84], pomp: [0, 204, 336, 84], balie: [344, 204, 336, 84],
  buiten: [688, 204, 336, 84], huur: [0, 292, 508, 84], regels: [516, 292, 508, 210],
} as const satisfies Record<string, Vak>;
const GANG_PX = 126;
const gangvak = (i: number): Vak => [(i % 4) * 256, 510 + Math.floor(i / 4) * (GANG_PX + 2), 252, GANG_PX];

export interface Bord {
  vak: Vak;
  plek: readonly [x: number, y: number, z: number];
  breed: number;
  /** Graden; 0 kijkt naar de ingang. */
  draai: number;
}

function vlak({ vak: [x, y, b, h], plek, breed, draai }: Bord, hoogPx: number): THREE.BufferGeometry {
  const vorm = new THREE.PlaneGeometry(breed, (breed * h) / b);
  const uv = vorm.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * b) / VEL_PX, 1 - (y + (1 - uv.getY(i)) * h) / hoogPx);
  return vorm.rotateY((draai * Math.PI) / 180).translate(...plek);
}

type Pen = CanvasRenderingContext2D;

export function tekst(pen: Pen, [x, y, b, h]: Vak, woorden: string, { vlak: achter = BLAUW, inkt = WIT, maat = 0.52 } = {}) {
  pen.fillStyle = achter;
  pen.fillRect(x, y, b, h);
  pen.fillStyle = inkt;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.font = `700 ${h * maat}px ${BORDLETTER}`;
  pen.fillText(woorden, x + b / 2, y + h * 0.53, b * 0.92);
}

function tekenRegels(pen: Pen, [x, y, b, h]: Vak) {
  pen.fillStyle = WIT;
  pen.fillRect(x, y, b, h);
  pen.fillStyle = BLAUW;
  pen.fillRect(x, y, b, 50);
  pen.textAlign = 'left';
  pen.textBaseline = 'middle';
  pen.fillStyle = WIT;
  pen.font = `700 30px ${BORDLETTER}`;
  pen.fillText('Zo werkt het', x + 18, y + 26);
  pen.fillStyle = '#26323b';
  pen.font = `500 25px ${BORDLETTER}`;
  ['1  Loop met je fiets aan de hand', '2  Zet hem in een vrij rek', '3  Onthoud de letter en het nummer'].forEach((regel, i) =>
    pen.fillText(regel, x + 18, y + 80 + i * 44, b - 30));
}

/** Vrije plekken in de bovenste en onderste laag. */
export interface Vrij {
  boven: number;
  onder: number;
}

/** Letter van de gang en hoeveel plekken er vrij zijn. */
function tekenGang(pen: Pen, [x, y, b, h]: Vak, letter: string, vrij: number) {
  tekst(pen, [x, y, b, h], '');
  pen.fillStyle = WIT;
  pen.font = `700 ${h * 0.78}px ${BORDLETTER}`;
  pen.fillText(letter, x + h * 0.48, y + h * 0.54);
  pen.fillStyle = '#0c1116';
  pen.fillRect(x + h * 0.95, y + h * 0.14, b - h * 1.05, h * 0.72);
  pen.fillStyle = vrij > 0 ? GROEN : ROOD;
  pen.font = `700 ${h * 0.4}px ${BORDLETTER}`;
  const midden = x + h * 0.95 + (b - h * 1.05) / 2;
  pen.fillText(String(vrij), midden, y + h * 0.42);
  pen.font = `600 ${h * 0.18}px ${BORDLETTER}`;
  pen.fillText('vrij', midden, y + h * 0.72);
}

/** Borden in een gewone stalling. */
export function hangBorden(maat: Maat, gangen: readonly Gang[], huur: boolean): Bord[] {
  const { breed, diep, hoog } = maat;
  const { x: pompX, z: pompZ } = pompplek(maat);
  const borden: Bord[] = [
    { vak: VAKKEN.gevel, plek: [0, hoog - 0.02, 0.01], breed: Math.min(3.2, breed * 0.6), draai: 0 },
    { vak: VAKKEN.hand, plek: [0, hoog - 0.5, -VOORZONE_M + 0.6], breed: 1.9, draai: 0 },
    { vak: VAKKEN.uitgang, plek: [0, hoog - 0.5, -VOORZONE_M + 0.58], breed: 1.9, draai: 180 },
    { vak: VAKKEN.uitgang, plek: [0, hoog - 0.5, -diep * 0.72], breed: 1.9, draai: 180 },
    { vak: VAKKEN.pomp, plek: [breed / 2 - 0.13, 1.95, pompZ], breed: 0.95, draai: -90 },
    { vak: VAKKEN.regels, plek: [pompX + 0.41, 1.75, pompZ - 1.35], breed: 1.15, draai: -90 },
  ];
  if (breed >= 9) {
    borden.push({ vak: VAKKEN.balie, plek: [-breed / 2 + 1.4, 0.62, -2.35], breed: 1.3, draai: 0 });
    borden.push({ vak: VAKKEN.buiten, plek: [breed / 2 - 0.13, 1.95, -VOORZONE_M + 1.1], breed: 1.25, draai: -90 });
  }
  if (huur) borden.push({ vak: VAKKEN.huur, plek: [-PAD_M - 1.2, hoog - 0.55, -VOORZONE_M + 1.2], breed: 1.5, draai: 0 });
  gangen.forEach(({ z, kant }, i) => {
    const plek = [kant * (PAD_M + 0.05), hoog - 0.55, z] as const;
    for (const draai of [90, -90]) {
      borden.push({ vak: gangvak(i), plek: [plek[0] + (draai > 0 ? 0.012 : -0.012), plek[1], z], breed: 0.95, draai });
    }
    for (const [zij, draai] of [[1, 0], [-1, 180]] as const) {
      borden.push({ vak: gangvak(i), plek: [kant * (PAD_M - 0.45), plek[1], z + zij * (GANG_BREED_M / 2 + 0.02)], breed: 0.8, draai });
    }
  });
  return borden;
}

type Vrijlijst = ReadonlyMap<string, Vrij>;

/** Eén vel met opschriften voor alle borden; `vast` tekent wat nooit verandert, `tel` de vrije plekken. */
export function maakVel(hoogPx: number, borden: readonly Bord[], vast: (pen: Pen) => void, tel: (pen: Pen, vrij: Vrijlijst) => void) {
  const doek = Object.assign(document.createElement('canvas'), { width: VEL_PX, height: hoogPx });
  const pen = doek.getContext('2d');
  if (pen) vast(pen);
  const beeld = new THREE.CanvasTexture(doek);
  beeld.colorSpace = THREE.SRGBColorSpace;
  beeld.anisotropy = 8;
  const materiaal = new THREE.MeshStandardMaterial({
    map: beeld, emissiveMap: beeld, emissive: '#ffffff', emissiveIntensity: 0.45, roughness: 0.6,
  });
  const mesh = new THREE.Mesh(mergeGeometries(borden.map((bord) => vlak(bord, hoogPx))), materiaal);
  return {
    mesh,
    zetVrij(vrij: Vrijlijst) {
      if (pen) tel(pen, vrij);
      beeld.needsUpdate = true;
    },
    opruimen() {
      mesh.geometry.dispose();
      materiaal.dispose();
      beeld.dispose();
    },
  };
}

/** Borden met gangletters, vrije plekken, uitgang en uitleg. */
export function maakBorden(borden: readonly Bord[], gangen: readonly Gang[]) {
  return maakVel(VEL_PX, borden, (pen) => {
    tekst(pen, VAKKEN.gevel, 'Fietsenstalling', { maat: 0.66 });
    tekst(pen, VAKKEN.hand, 'Fiets aan de hand');
    tekst(pen, VAKKEN.uitgang, '↑ Uitgang', { vlak: '#1d7a4a' });
    tekst(pen, VAKKEN.pomp, 'Fietspomp');
    tekst(pen, VAKKEN.balie, 'Beheerder');
    tekst(pen, VAKKEN.buiten, 'Grote fietsen');
    tekst(pen, VAKKEN.huur, 'Huurfietsen', { vlak: '#e3b21e', inkt: '#1b2733' });
    tekenRegels(pen, VAKKEN.regels);
  }, (pen, vrij) => gangen.forEach(({ letter }, i) => {
    const { boven, onder } = vrij.get(letter) ?? { boven: 0, onder: 0 };
    tekenGang(pen, gangvak(i), letter, boven + onder);
  }));
}
