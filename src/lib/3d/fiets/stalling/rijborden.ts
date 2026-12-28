import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Punt } from '../../spoor/spoorpad';
import { BORDLETTER } from '../../borden/tekenSpoorbord';
import { maakVel, tekst, type Bord, type Vak } from './borden';
import { rijvak, tekenRij } from './zaalborden';

const [BLAUW, WIT, SCHERM, GROEN] = ['#0c1f9e', '#f2f4f8', '#0c0f14', '#35d07f'];
const HOOG_PX = 1240;
const [NAAM, UITLEG] = [[0, 1030, 700, 96], [704, 1030, 316, 200]] as const satisfies readonly Vak[];

/** Waar bij een rij een bord hangt, en waar een cijfer op de vloer staat. */
export interface Rijplek {
  rij: string;
  /** `naar` is de kant van x waar de rij vanaf het bord ligt. */
  borden: readonly { plek: Punt; naar: 1 | -1 }[];
  cijfers: readonly Punt[];
}

export interface Rijborden {
  rijen: readonly Rijplek[];
  /** Hoogte van het plafond. */
  hoog: number;
  naam: string;
  /** Kop van het uitlegbord. */
  kop: string;
  /** Waar het naambord en het uitlegbord hangen. */
  bijDeur: { naam: Bord['plek']; uitleg: Bord['plek']; draai: number };
}

/** Fiets in lijnen, zoals op de blauwe borden. */
function tekenFiets(pen: CanvasRenderingContext2D, x: number, y: number, maat: number) {
  pen.strokeStyle = WIT;
  pen.lineWidth = maat * 0.07;
  const p = (a: number, b: number): [number, number] => [x + a * maat, y + b * maat];
  for (const wiel of [0.24, 1.16]) {
    pen.beginPath();
    pen.arc(...p(wiel, 0), maat * 0.23, 0, Math.PI * 2);
    pen.stroke();
  }
  pen.beginPath();
  pen.moveTo(...p(0.24, 0));
  for (const [a, b] of [[0.48, -0.42], [0.98, -0.42], [0.66, 0], [0.24, 0]] as const) pen.lineTo(...p(a, b));
  pen.moveTo(...p(0.66, 0));
  pen.lineTo(...p(0.42, -0.56));
  pen.moveTo(...p(1.16, 0));
  pen.lineTo(...p(0.94, -0.6));
  pen.lineTo(...p(1.12, -0.6));
  pen.stroke();
}

function tekenNaam(pen: CanvasRenderingContext2D, naam: string, vrij: number) {
  const [x, y, b, h] = NAAM;
  pen.fillStyle = BLAUW;
  pen.fillRect(x, y, b, h);
  tekenFiets(pen, x + 84, y + 64, 74);
  pen.fillStyle = WIT;
  pen.textAlign = 'left';
  pen.textBaseline = 'middle';
  pen.font = `700 72px ${BORDLETTER}`;
  pen.fillText('P', x + 24, y + 52);
  pen.fillText(naam, x + 212, y + 52, 250);
  pen.fillStyle = SCHERM;
  pen.fillRect(x + 480, y + 12, 204, 72);
  pen.fillStyle = GROEN;
  pen.textAlign = 'center';
  pen.font = `700 64px ${BORDLETTER}`;
  pen.fillText(vrij > 0 ? String(vrij) : 'VOL', x + 582, y + 52, 190);
}

function tekenUitleg(pen: CanvasRenderingContext2D, kop: string) {
  const [x, y, , h] = UITLEG;
  tekst(pen, UITLEG, '', { vlak: BLAUW });
  pen.fillStyle = WIT;
  pen.textAlign = 'left';
  pen.font = `700 34px ${BORDLETTER}`;
  pen.fillText(kop, x + 18, y + 38);
  pen.font = `500 23px ${BORDLETTER}`;
  ['Fiets aan de hand', 'Zet hem in een vrij rek', 'Onthoud rij en nummer'].forEach((regel, i) =>
    pen.fillText(regel, x + 18, y + 88 + (i * h) / 6));
}

/** Boven elke gang een bord, van twee kanten te lezen, en bij de ingang de naam met het aantal vrije plekken. */
const hangOp = ({ rijen, hoog, bijDeur: { naam, uitleg, draai } }: Rijborden): Bord[] => [
  ...rijen.flatMap(({ borden }, i) => borden.flatMap(({ plek: [x, z], naar }): Bord[] => [
    { vak: rijvak(i, naar < 0 ? 'links' : 'rechts'), plek: [x, hoog - 0.2, z + 0.03], breed: 1.85, draai: 0 },
    { vak: rijvak(i, naar < 0 ? 'rechts' : 'links'), plek: [x, hoog - 0.2, z - 0.03], breed: 1.85, draai: 180 },
  ])),
  { vak: NAAM, plek: naam, breed: 1.9, draai }, { vak: UITLEG, plek: uitleg, breed: 0.95, draai },
];

/** Grote grijze cijfers op de vloer, aan beide einden van elke gang. */
function legCijfers(rijen: readonly Rijplek[]) {
  const doek = Object.assign(document.createElement('canvas'), { width: rijen.length * 128, height: 128 });
  const pen = doek.getContext('2d');
  if (pen) {
    pen.fillStyle = '#ffffff';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.font = `600 120px ${BORDLETTER}`;
    rijen.forEach(({ rij }, i) => pen.fillText(rij, i * 128 + 64, 70));
  }
  const beeld = new THREE.CanvasTexture(doek);
  const materiaal = new THREE.MeshStandardMaterial({
    alphaMap: beeld, color: '#6b6c6d', transparent: true, depthWrite: false, roughness: 0.8,
  });
  // Zonder tekenvlak zou de hele tegel grijs zijn.
  materiaal.visible = !!pen;
  const vormen = rijen.flatMap(({ cijfers }, i) => cijfers.map(([x, z]) => {
    const vorm = new THREE.PlaneGeometry(0.9, 0.9);
    const uv = vorm.getAttribute('uv');
    for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / rijen.length);
    // Rechtop voor wie naar het noorden kijkt, naar +x.
    return vorm.rotateX(-Math.PI / 2).rotateY(-Math.PI / 2).translate(x, 0.008, z);
  }));
  return { mesh: new THREE.Mesh(mergeGeometries(vormen), materiaal), materiaal, beeld };
}

/** Borden boven de rijen van een kelder, met het aantal vrije plekken boven en onder. */
export function maakRijborden(opzet: Rijborden) {
  const { rijen, naam, kop } = opzet;
  const vel = maakVel(HOOG_PX, hangOp(opzet), (pen) => tekenUitleg(pen, kop), (pen, vrij) => {
    let som = 0;
    rijen.forEach(({ rij }, i) => {
      const aantal = vrij.get(rij) ?? { boven: 0, onder: 0 };
      som += aantal.boven + aantal.onder;
      for (const pijl of ['links', 'rechts'] as const) tekenRij(pen, rijvak(i, pijl), { rij, delen: [''] }, pijl, aantal);
    });
    tekenNaam(pen, naam, som);
  });
  if (!rijen.some(({ cijfers }) => cijfers.length)) return vel;
  const cijfers = legCijfers(rijen);
  vel.mesh.add(cijfers.mesh);
  return {
    ...vel,
    opruimen() {
      vel.opruimen();
      cijfers.mesh.geometry.dispose();
      cijfers.materiaal.dispose();
      cijfers.beeld.dispose();
    },
  };
}
