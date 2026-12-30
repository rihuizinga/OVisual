import * as THREE from 'three';
import { BORDLETTER } from '../../../../borden/tekenSpoorbord';
import { BORD_HOOG, LEUNT, PANEEL, type Infobord } from './lijst';

const [BREED, HOOG, RAND] = [1024, Math.round((1024 * PANEEL.hoog) / PANEEL.breed), 56];
const [KOP_PX, TEKST_PX, REGEL_PX] = [66, 52, 68];
/** Zo ver ligt de tekst voor het paneel met streepjes, in de maten van het paneel. */
const VOOR_M = 0.024;

type Meter = Pick<CanvasRenderingContext2D, 'measureText'>;

/** Verdeelt een tekst over regels die niet breder zijn dan `breed`. */
export function breekRegels(stift: Meter, tekst: string, breed: number): string[] {
  const regels: string[] = [];
  let regel = '';
  for (const woord of tekst.split(' ')) {
    const langer = regel ? `${regel} ${woord}` : woord;
    if (regel && stift.measureText(langer).width > breed) {
      regels.push(regel);
      regel = woord;
    } else regel = langer;
  }
  return [...regels, regel];
}

function teken({ kop, tekst }: Pick<Infobord, 'kop' | 'tekst'>): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [BREED, HOOG];
  const stift = canvas.getContext('2d');
  if (stift) {
    stift.fillStyle = '#1c2430';
    stift.fillRect(0, 0, BREED, HOOG);
    stift.fillStyle = '#ffffff';
    stift.textBaseline = 'top';
    stift.font = `700 ${KOP_PX}px ${BORDLETTER}`;
    stift.fillText(kop, RAND, RAND, BREED - RAND * 2);
    stift.font = `500 ${TEKST_PX}px ${BORDLETTER}`;
    breekRegels(stift, tekst, BREED - RAND * 2).forEach((regel, i) => stift.fillText(regel, RAND, RAND + KOP_PX + 40 + i * REGEL_PX));
  }
  const beeld = new THREE.CanvasTexture(canvas);
  [beeld.colorSpace, beeld.anisotropy] = [THREE.SRGBColorSpace, 8];
  return beeld;
}

/** De echte tekst op het bord. Alleen voor wie er vlakbij staat: elk vel kost een paar megabyte. */
export function maakPaneel(bord: Pick<Infobord, 'kop' | 'tekst'>) {
  const map = teken(bord);
  // Een beetje eigen licht, zodat je het ook in het donker leest.
  const materiaal = new THREE.MeshStandardMaterial({ map, roughness: 0.8, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.35 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(PANEEL.breed, PANEEL.hoog), materiaal);
  mesh.rotation.x = -LEUNT;
  mesh.position.set(0, BORD_HOOG + Math.sin(LEUNT) * VOOR_M, Math.cos(LEUNT) * VOOR_M);
  return {
    mesh,
    opruimen() {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      materiaal.dispose();
      map.dispose();
    },
  };
}
