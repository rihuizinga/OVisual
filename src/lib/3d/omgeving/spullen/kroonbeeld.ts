import * as THREE from 'three';
import { maakToeval } from '../../fiets/toeval';
import type { Blad } from './seizoen';

const MAAT = 512;
/** Links op het beeld ligt een strook schors, rechts een tak met twijgen en blad. */
export const SCHORS_DEEL = 0.125;
const TAKKLEUR = '#6a6054';

type Penseel = CanvasRenderingContext2D;

function tekenSchors(pen: Penseel, toeval: () => number) {
  const breed = MAAT * SCHORS_DEEL;
  pen.fillStyle = '#74695c';
  pen.fillRect(0, 0, breed, MAAT);
  // Eerst grote zachte vlekken, dan veel fijne groeven: met een paar dikke strepen lijkt de stam een zebra.
  for (let i = 0; i < 40; i++) {
    const [x, y, straal] = [toeval() * breed, toeval() * MAAT, 14 + toeval() * 26];
    const vlek = pen.createRadialGradient(x, y, 0, x, y, straal);
    const kleur = toeval() < 0.5 ? '58,52,42' : '128,126,104';
    vlek.addColorStop(0, `rgba(${kleur},.22)`);
    vlek.addColorStop(1, `rgba(${kleur},0)`);
    pen.fillStyle = vlek;
    pen.fillRect(0, y - straal, breed, straal * 2);
  }
  for (let i = 0; i < 1500; i++) {
    pen.fillStyle = toeval() < 0.6 ? 'rgba(35,29,24,.2)' : 'rgba(168,156,138,.14)';
    pen.fillRect(Math.floor(toeval() * breed), toeval() * MAAT, 1, 5 + toeval() * 16);
  }
}

interface Tak { x: number; y: number; hoek: number; lengte: number; dik: number }

/** Tekent een tak die zich splitst, en geeft de uiteinden waar blad aan komt. */
function tekenTak(pen: Penseel, toeval: () => number, { x, y, hoek, lengte, dik }: Tak, toppen: [number, number][]) {
  const [eindX, eindY] = [x + Math.cos(hoek) * lengte, y - Math.sin(hoek) * lengte];
  pen.lineWidth = dik;
  pen.beginPath();
  pen.moveTo(x, y);
  pen.quadraticCurveTo((x + eindX) / 2 + (toeval() - 0.5) * lengte * 0.3, (y + eindY) / 2, eindX, eindY);
  pen.stroke();
  toppen.push([eindX, eindY]);
  if (lengte < 34) return;
  const zijtakken = lengte > 100 ? 4 : 3;
  for (let i = 0; i < zijtakken; i++) {
    const bij = 0.35 + 0.65 * ((i + toeval()) / zijtakken);
    const zij = (i % 2 ? 1 : -1) * (0.35 + toeval() * 0.55);
    const begin = { x: x + (eindX - x) * bij, y: y + (eindY - y) * bij };
    tekenTak(pen, toeval, { ...begin, hoek: hoek + zij, lengte: lengte * (0.5 + toeval() * 0.2), dik: Math.max(1.5, dik * 0.5) }, toppen);
  }
}

/** Blad blijft binnen een ovaal, anders zie je de hoeken van het vel in de lucht staan. */
const inKroon = (x: number, y: number) =>
  ((x / MAAT - (1 + SCHORS_DEEL) / 2) / ((1 - SCHORS_DEEL) / 2)) ** 2 + ((y / MAAT - 0.5) / 0.5) ** 2 < 0.94;

function tekenBlad(pen: Penseel, toeval: () => number, toppen: readonly [number, number][], { vol, kleuren }: Blad) {
  for (const [x, y] of toppen) {
    for (let i = 0; i < 11; i++) {
      if (toeval() > vol) continue;
      pen.fillStyle = kleuren[Math.floor(toeval() * kleuren.length)]!;
      const [bladX, bladY] = [x + (toeval() - 0.5) * 52, y + (toeval() - 0.5) * 52];
      if (!inKroon(bladX, bladY)) continue;
      pen.beginPath();
      pen.ellipse(bladX, bladY, 5 + toeval() * 5, 3 + toeval() * 3, toeval() * Math.PI, 0, Math.PI * 2);
      pen.fill();
    }
  }
}

/**
 * Geeft doorzichtige punten de kleur van een tak. Van veraf lopen ze over in de twijgen ernaast, en een tekenvel bewaart
 * van een doorzichtig punt alleen zwart: daar werden de kronen donker van.
 */
function metRandkleur({ data, width, height }: ImageData): THREE.DataTexture {
  const tak = new THREE.Color(TAKKLEUR).getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace);
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) data.set([tak.r * 255, tak.g * 255, tak.b * 255], i);
  }
  const beeld = new THREE.DataTexture(new Uint8Array(data.buffer), width, height);
  beeld.flipY = true;
  beeld.generateMipmaps = true;
  beeld.minFilter = THREE.LinearMipmapLinearFilter;
  beeld.magFilter = THREE.LinearFilter;
  beeld.needsUpdate = true;
  return beeld;
}

/** Eén beeld voor de hele boom, zodat stam en kroon samen één tekenopdracht zijn. */
export function maakKroonbeeld(blad: Blad): THREE.DataTexture {
  const doek = document.createElement('canvas');
  doek.width = doek.height = MAAT;
  const pen = doek.getContext('2d')!;
  const toeval = maakToeval(11);
  tekenSchors(pen, toeval);
  pen.save();
  pen.beginPath();
  pen.rect(MAAT * SCHORS_DEEL + 4, 0, MAAT, MAAT);
  pen.clip();
  pen.strokeStyle = TAKKLEUR;
  pen.lineCap = 'round';
  const [midden, toppen]: [number, [number, number][]] = [MAAT * (0.5 + SCHORS_DEEL / 2), []];
  for (const scheef of [-0.75, -0.25, 0.2, 0.7]) {
    tekenTak(pen, toeval, { x: midden + scheef * 20, y: MAAT, hoek: Math.PI / 2 - scheef, lengte: 200, dik: 6 }, toppen);
  }
  tekenBlad(pen, toeval, toppen, blad);
  pen.restore();
  const beeld = metRandkleur(pen.getImageData(0, 0, MAAT, MAAT));
  beeld.colorSpace = THREE.SRGBColorSpace;
  beeld.anisotropy = 4;
  return beeld;
}
