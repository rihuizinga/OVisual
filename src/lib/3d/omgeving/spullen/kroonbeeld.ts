import * as THREE from 'three';
import { maakToeval } from '../../fiets/toeval';
import type { Blad } from './seizoen';

const MAAT = 512;
/** Links op het beeld ligt een strook schors, rechts een tak met twijgen en blad. */
export const SCHORS_DEEL = 0.125;
const TAKKLEUR = '#5b5147';

type Penseel = CanvasRenderingContext2D;

function tekenSchors(pen: Penseel, toeval: () => number) {
  const breed = MAAT * SCHORS_DEEL;
  pen.fillStyle = '#6a5f53';
  pen.fillRect(0, 0, breed, MAAT);
  for (let i = 0; i < 260; i++) {
    pen.fillStyle = toeval() < 0.5 ? 'rgba(35,29,24,.35)' : 'rgba(160,148,130,.25)';
    pen.fillRect(toeval() * breed, toeval() * MAAT, 1 + toeval() * 3, 12 + toeval() * 46);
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

/** Eén beeld voor de hele boom, zodat stam en kroon samen één tekenopdracht zijn. */
export function maakKroonbeeld(blad: Blad): THREE.CanvasTexture {
  const doek = document.createElement('canvas');
  doek.width = doek.height = MAAT;
  const pen = doek.getContext('2d')!;
  const toeval = maakToeval(11);
  // Doorzichtige punten houden de kleur van de tak, anders krijgt elke twijg een witte rand.
  pen.fillStyle = 'rgba(91,81,71,.004)';
  pen.fillRect(0, 0, MAAT, MAAT);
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
  const beeld = new THREE.CanvasTexture(doek);
  beeld.colorSpace = THREE.SRGBColorSpace;
  beeld.anisotropy = 4;
  return beeld;
}
