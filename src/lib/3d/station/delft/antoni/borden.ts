import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { maakVel, rijvak, tekenRij, tekst, type Bord, type Kelder, type Vak } from '../../../fiets';
import { BORDLETTER } from '../../../borden/tekenSpoorbord';
import { DEUR, HAL_HOOG, KNIK, RIJPLEKKEN, TRAP_M } from './plan';

const [BLAUW, WIT, SCHERM, GROEN] = ['#0c1f9e', '#f2f4f8', '#0c0f14', '#35d07f'];
const HOOG_PX = 1024;
const RIJEN = RIJPLEKKEN.map(({ rij }) => ({ rij, delen: [''] }));
const [NAAM, UITLEG] = [[0, 820, 700, 96], [704, 820, 316, 200]] as const satisfies readonly Vak[];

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

function tekenNaam(pen: CanvasRenderingContext2D, vrij: number) {
  const [x, y, b, h] = NAAM;
  pen.fillStyle = BLAUW;
  pen.fillRect(x, y, b, h);
  tekenFiets(pen, x + 84, y + 64, 74);
  pen.fillStyle = WIT;
  pen.textAlign = 'left';
  pen.textBaseline = 'middle';
  pen.font = `700 72px ${BORDLETTER}`;
  pen.fillText('P', x + 24, y + 52);
  pen.fillText('Antoni', x + 212, y + 52, 250);
  pen.fillStyle = SCHERM;
  pen.fillRect(x + 480, y + 12, 204, 72);
  pen.fillStyle = GROEN;
  pen.textAlign = 'center';
  pen.font = `700 64px ${BORDLETTER}`;
  pen.fillText(vrij > 0 ? String(vrij) : 'VOL', x + 582, y + 52, 190);
}

function tekenUitleg(pen: CanvasRenderingContext2D) {
  const [x, y, , h] = UITLEG;
  tekst(pen, UITLEG, '', { vlak: BLAUW });
  pen.fillStyle = WIT;
  pen.textAlign = 'left';
  pen.font = `700 34px ${BORDLETTER}`;
  pen.fillText('Stalling 3', x + 18, y + 38);
  pen.font = `500 23px ${BORDLETTER}`;
  ['Fiets aan de hand', 'Zet hem in een vrij rek', 'Onthoud rij en nummer'].forEach((regel, i) =>
    pen.fillText(regel, x + 18, y + 88 + (i * h) / 6));
}

/** Boven elke gang een bord, van twee kanten te lezen, en bij de trap de naam met het aantal vrije plekken. */
function hangOp(): Bord[] {
  const [deur, knik] = [DEUR[1], KNIK[1]];
  const wand = (deel: number, y: number): Bord['plek'] => (
    [deur[0] + (knik[0] - deur[0]) * deel - 0.03, y, deur[1] + (knik[1] - deur[1]) * deel - 0.08]);
  const draai = (Math.atan2(-(knik[1] - deur[1]), knik[0] - deur[0]) * 180) / Math.PI;
  return [
    ...RIJPLEKKEN.flatMap(({ bord: [x, z] }, i): Bord[] => [
      { vak: rijvak(i, 'links'), plek: [x, HAL_HOOG - 0.2, z + 0.03], breed: 1.85, draai: 0 },
      { vak: rijvak(i, 'rechts'), plek: [x, HAL_HOOG - 0.2, z - 0.03], breed: 1.85, draai: 180 },
    ]),
    { vak: NAAM, plek: wand(0.5, TRAP_M + 2.05), breed: 1.9, draai }, { vak: UITLEG, plek: wand(0.5, TRAP_M + 1.3), breed: 0.95, draai },
  ];
}

/** Grote grijze cijfers op de vloer, aan beide einden van elke gang. */
function legCijfers() {
  const doek = Object.assign(document.createElement('canvas'), { width: 1152, height: 128 });
  const pen = doek.getContext('2d');
  if (pen) {
    pen.fillStyle = '#ffffff';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.font = `600 120px ${BORDLETTER}`;
    RIJPLEKKEN.forEach(({ rij }, i) => pen.fillText(rij, i * 128 + 64, 70));
  }
  const beeld = new THREE.CanvasTexture(doek);
  const materiaal = new THREE.MeshStandardMaterial({
    alphaMap: beeld, color: '#6b6c6d', transparent: true, depthWrite: false, roughness: 0.8,
  });
  // Zonder tekenvlak zou de hele tegel grijs zijn.
  materiaal.visible = !!pen;
  const vormen = RIJPLEKKEN.flatMap(({ cijfers }, i) => cijfers.map(([x, z]) => {
    const vorm = new THREE.PlaneGeometry(0.9, 0.9);
    const uv = vorm.getAttribute('uv');
    for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / RIJPLEKKEN.length);
    // Rechtop voor wie naar het noorden kijkt, naar +x.
    return vorm.rotateX(-Math.PI / 2).rotateY(-Math.PI / 2).translate(x, 0.008, z);
  }));
  return { mesh: new THREE.Mesh(mergeGeometries(vormen), materiaal), materiaal, beeld };
}

export function maakAntoniborden(): Kelder['borden'] {
  const vel = maakVel(HOOG_PX, hangOp(), tekenUitleg, (pen, vrij) => {
    let som = 0;
    RIJEN.forEach((bord, i) => {
      const aantal = vrij.get(bord.rij) ?? { boven: 0, onder: 0 };
      som += aantal.boven + aantal.onder;
      for (const pijl of ['links', 'rechts'] as const) tekenRij(pen, rijvak(i, pijl), bord, pijl, aantal);
    });
    tekenNaam(pen, som);
  });
  const cijfers = legCijfers();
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
