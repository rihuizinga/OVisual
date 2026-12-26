import * as THREE from 'three';
import { BORDLETTER, NS_BLAUW, tekenSpoorbord } from './tekenSpoorbord';

interface Bordsoort {
  /** In meters, of als deel van het scherm bij een vaste maat. */
  hoogte: number;
  /** Even groot op het scherm, hoe ver je ook kijkt. */
  vasteMaat?: true;
  /** Schijnt door gebouwen en vloeren heen. */
  bovenop?: true;
}

const SOORTEN = {
  gewoon: { hoogte: 1.6 },
  eigen: { hoogte: 2.8, bovenop: true },
  route: { hoogte: 0.085, vasteMaat: true, bovenop: true },
  stap: { hoogte: 0.036, vasteMaat: true, bovenop: true },
} satisfies Record<string, Bordsoort>;

type Soort = keyof typeof SOORTEN;

function maakSprite(canvas: HTMLCanvasElement, soort: Soort): THREE.Sprite {
  const { hoogte, vasteMaat, bovenop }: Bordsoort = SOORTEN[soort];
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const materiaal = new THREE.SpriteMaterial({ map, depthTest: !bovenop, toneMapped: false, fog: false, sizeAttenuation: !vasteMaat });
  const bord = new THREE.Sprite(materiaal);
  bord.scale.set((hoogte * canvas.width) / canvas.height, hoogte, 1);
  bord.renderOrder = vasteMaat ? 14 : bovenop ? 12 : 0;
  return bord;
}

/** Blauw bordje met een pijl of korte tekst, dat altijd naar de kijker wijst. */
export function maakBord(tekst: string, soort: 'gewoon' | 'stap'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const stift = canvas.getContext('2d')!;
  const letter = `700 84px ${BORDLETTER}`;
  canvas.height = 128;
  stift.font = letter;
  canvas.width = Math.max(112, Math.ceil(stift.measureText(tekst).width) + 48);
  stift.fillStyle = NS_BLAUW;
  stift.beginPath();
  stift.roundRect(3, 3, canvas.width - 6, 122, 16);
  stift.fill();
  stift.fillStyle = '#ffffff';
  stift.font = letter;
  stift.textAlign = 'center';
  stift.textBaseline = 'middle';
  stift.fillText(tekst, canvas.width / 2, 70);
  return maakSprite(canvas, soort);
}

/** Spoorbord zoals op het perron; je eigen spoor is groter, met een gele rand. */
export function maakSpoorbord(nummer: string, soort: 'gewoon' | 'eigen' | 'route', woord = 'spoor'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const stift = canvas.getContext('2d')!;
  stift.fillStyle = soort === 'gewoon' ? NS_BLAUW : '#ffc917';
  stift.fillRect(0, 0, 256, 256);
  const rand = soort === 'gewoon' ? 8 : 16;
  tekenSpoorbord(stift, nummer, [rand, rand, 256 - rand * 2], woord);
  return maakSprite(canvas, soort);
}
