import * as THREE from 'three';
import { maakToeval } from '../../../../fiets/toeval';
import { tekenBord } from './bord';
import { tekenBoeken, tekenGlaswerk } from './kast';
import { opVel, PUT, VEL, vul, wandX, type Stift } from './perspectief';

/** Kleiner dan het vel: genoeg scherpte vanaf de kijkplek, en minder geheugen op een telefoon. */
const SCHAAL = 0.75;

/** De hele put van boven: alles wat je tekent blijft hierbinnen. */
function omtrek(stift: Stift, ruim: number) {
  const [voor, achter] = [opVel(wandX(PUT.voor) + ruim, 0, PUT.voor), opVel(wandX(PUT.achter) + ruim, 0, PUT.achter)];
  stift.beginPath();
  stift.moveTo(-voor[0], voor[1]);
  stift.lineTo(-achter[0], achter[1]);
  stift.ellipse(0, achter[1], achter[0], 30, 0, Math.PI, 0);
  stift.lineTo(voor[0], voor[1]);
  stift.closePath();
}

/** De witte rand rondom, met vooraan een grijze streep eronder. */
function tekenRand(stift: Stift) {
  omtrek(stift, 0.17);
  stift.fillStyle = '#dfe3e6';
  stift.fill();
  const [x, y] = opVel(wandX(PUT.voor) + 0.17, 0, PUT.voor);
  vul(stift, [[-x, y - 2], [x, y - 2], [x + 28, y + 46], [-x - 28, y + 46]], '#eef0f0');
  vul(stift, [[-x - 28, y + 46], [x + 28, y + 46], [x + 50, y + 94], [-x - 50, y + 94]], '#8f949d');
}

/** Het bakje van de zuil achterin: donker van binnen, met draden naar een punt. */
function tekenTop(stift: Stift) {
  const [half, y] = opVel(PUT.halfAchter, 0, PUT.achter);
  stift.beginPath();
  stift.ellipse(0, y, half, 27, 0, 0, Math.PI * 2);
  const binnen = stift.createLinearGradient(-half, 0, half, 0);
  binnen.addColorStop(0, '#5f656c');
  binnen.addColorStop(0.45, '#2b2f35');
  binnen.addColorStop(1, '#7b8188');
  stift.fillStyle = binnen;
  stift.fill();
  stift.lineWidth = 7;
  stift.strokeStyle = '#d9dde0';
  stift.stroke();
  stift.lineWidth = 2;
  stift.strokeStyle = '#c9d2d8';
  for (const x of [-75, -50, -26, 0, 26, 50, 75]) {
    stift.beginPath();
    stift.moveTo(28, y - 52);
    stift.lineTo(28 + x, y + 20 - Math.abs(x) * 0.08);
    stift.stroke();
  }
}

/** Voegen van de klinkers en wat slijtage: het is verf op straat. */
function tekenSlijtage(stift: Stift) {
  const toeval = maakToeval(31);
  stift.strokeStyle = 'rgba(40, 40, 46, 0.16)';
  stift.lineWidth = 1.5;
  for (let ver = PUT.voor - 0.25; ver < PUT.achter; ver += 0.11) {
    const [x, y] = opVel(2.3, 0, ver);
    stift.beginPath();
    stift.moveTo(-x, y);
    stift.lineTo(x, y);
    stift.stroke();
    for (let k = -11; k < 11; k++) {
      const breed = (k + (Math.round(ver / 0.11) % 2) * 0.5 + toeval() * 0.04) * 0.21;
      const [a, b] = [opVel(breed, 0, ver), opVel(breed, 0, ver + 0.11)];
      stift.beginPath();
      stift.moveTo(...a);
      stift.lineTo(...b);
      stift.stroke();
    }
  }
}

/** Tekent de straattekening opnieuw naar een foto: links glaswerk, rechts boeken, achterin een schoolbord met een meisje op een ladder. */
export function maakSchildering(): THREE.CanvasTexture {
  const doek = document.createElement('canvas');
  [doek.width, doek.height] = [VEL.breed * SCHAAL, VEL.hoog * SCHAAL];
  const stift = doek.getContext('2d');
  if (stift) {
    stift.setTransform(SCHAAL, 0, 0, SCHAAL, -VEL.links * SCHAAL, -VEL.boven * SCHAAL);
    stift.lineJoin = stift.lineCap = 'round';
    tekenRand(stift);
    stift.save();
    omtrek(stift, 0);
    stift.clip();
    tekenGlaswerk(stift);
    tekenBoeken(stift);
    tekenBord(stift);
    stift.restore();
    tekenTop(stift);
    // Alleen op de verf, niet op de straat ernaast.
    stift.globalCompositeOperation = 'source-atop';
    tekenSlijtage(stift);
  }
  const beeld = new THREE.CanvasTexture(doek);
  beeld.colorSpace = THREE.SRGBColorSpace;
  beeld.anisotropy = 8;
  return beeld;
}
