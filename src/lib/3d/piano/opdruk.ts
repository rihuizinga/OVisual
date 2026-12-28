import * as THREE from 'three';
import { laatTekeningLos } from '@/lib/3d/licht/zuinig';
import { nsLogo } from '../merken/ns';
import { metBinnenlicht } from '../station/basis/binnenlicht';
import type { Bouwplaats } from '../station/basis/bouwplaats';
import { tekenvel, type Stift } from '../station/basis/tekenvel';
import { LETTER } from '../winkel/vorm/vel';
import { MAAT } from './maten';
import { tekenNoot, tekenSleutel } from './sleutel';

export const PIANOBLAUW = '#1f2f9c';
export const BANDWIT = '#f4f4f0';

/** Eén vel voor alle opdruk: links en boven de hoek, dan breedte en hoogte in beeldpunten. */
export const VEL = [1024, 848] as const;
type Vak = readonly [x: number, y: number, breed: number, hoog: number];
const [STICKER, SLEUTEL, BAND]: [Vak, Vak, Vak] = [[0, 0, 700, 700], [704, 0, 320, 598], [0, 704, 1024, 137]];

/** Plaatsen van de opdruk op de kast; `kast.ts` tekent de witte banden er zelf onder. */
export const BANDEN = { hoog: 0.2, onder: [0.18, 0.965] } as const;
const [SLEUTEL_B, SLEUTEL_Y] = [0.3, 0.672];
/** Aan de kant van de hal, waar de mensen staan; met de letters naar hen toe. */
const [STICKER_R, STICKER_Z] = [1.75, -0.6];
/** De halvloer ligt iets boven de rekenhoogte. */
const VLOER_M = 0.034;
const LOS_M = 0.0015;

function tekenRand(stift: Stift, tekst: string, straal: number, maat: number) {
  stift.font = `800 ${maat}px ${LETTER}`;
  stift.textAlign = 'center';
  stift.textBaseline = 'middle';
  const letters = [...tekst];
  const breed = letters.map((letter) => (letter === '♪' ? maat * 1.1 : stift.measureText(letter).width));
  const totaal = breed.reduce((som, een) => som + een, 0);
  const vrij = (Math.PI * 2 * straal - totaal) / letters.length;
  let langs = 0;
  letters.forEach((letter, i) => {
    stift.save();
    stift.rotate((langs + (breed[i]! + vrij) / 2) / straal - Math.PI / 2);
    if (letter === '♪') tekenNoot(stift, 0, -straal, maat);
    else stift.fillText(letter, 0, -straal);
    stift.restore();
    langs += breed[i]! + vrij;
  });
}

function tekenSticker(stift: Stift, straal: number) {
  const schijf = (deel: number, kleur: string) => {
    stift.fillStyle = kleur;
    stift.beginPath();
    stift.arc(0, 0, straal * deel, 0, Math.PI * 2);
    stift.fill();
  };
  schijf(1.01, PIANOBLAUW);
  schijf(0.76, BANDWIT);
  schijf(0.7, PIANOBLAUW);
  stift.fillStyle = BANDWIT;
  tekenRand(stift, 'DEEL JE TALENT ♪ SHARE YOUR TALENT ♪ ', straal * 0.878, straal * 0.15);
  // Rechts van het midden, vanuit de hal gezien.
  tekenSleutel(stift, straal * 0.36, -straal * 0.36, straal * 0.84);
  stift.save();
  stift.translate(-straal * 0.36, straal * 0.3);
  nsLogo(BANDWIT)(stift, straal * 0.3, straal * 0.13);
  stift.restore();
  stift.font = `700 ${straal * 0.075}px ${LETTER}`;
  stift.fillText('publicpianos', -straal * 0.21, straal * 0.5);
}

function tekenBand(stift: Stift, breed: number, hoog: number) {
  stift.fillStyle = BANDWIT;
  stift.fillRect(0, 0, breed, hoog);
  stift.fillStyle = PIANOBLAUW;
  stift.font = `800 ${hoog * 0.4}px ${LETTER}`;
  stift.textAlign = 'center';
  stift.textBaseline = 'middle';
  stift.fillText('DEEL JE TALENT', breed / 2, hoog * 0.29);
  stift.fillText('SHARE YOUR TALENT', breed / 2, hoog * 0.73);
  for (const kant of [-1, 1]) tekenNoot(stift, breed * (0.5 + kant * 0.4), hoog * 0.53, hoog * 0.8);
}

function tekenAlles(stift: Stift) {
  const inVak = ([x, y, breed, hoog]: Vak, teken: () => void) => {
    stift.save();
    stift.beginPath();
    stift.rect(x, y, breed, hoog);
    stift.clip();
    stift.translate(x, y);
    teken();
    stift.restore();
  };
  // Alles wat leeg blijft is ook blauw, zodat er van verder weg nooit een rand oplicht.
  stift.fillStyle = PIANOBLAUW;
  stift.fillRect(0, 0, ...VEL);
  inVak(STICKER, () => {
    stift.translate(STICKER[2] / 2, STICKER[3] / 2);
    tekenSticker(stift, STICKER[2] / 2);
  });
  inVak(SLEUTEL, () => {
    stift.fillStyle = BANDWIT;
    tekenSleutel(stift, SLEUTEL[2] / 2, SLEUTEL[3] * 0.03, SLEUTEL[3] * 0.94);
  });
  inVak(BAND, () => tekenBand(stift, BAND[2], BAND[3]));
}

/** Legt een vorm op zijn stuk van het vel. */
function uitVak(vorm: THREE.BufferGeometry, [x, y, breed, hoog]: Vak): THREE.BufferGeometry {
  const uv = vorm.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * breed) / VEL[0], 1 - (y + (1 - uv.getY(i)) * hoog) / VEL[1]);
  return vorm;
}

/** Tekst op de banden voor en achter, vioolsleutels op de zijkanten en de sticker op de vloer. */
export function opdrukvormen(): THREE.BufferGeometry[] {
  const voor = MAAT.achter + MAAT.kastDiep;
  const banden = BANDEN.onder.flatMap((onder) => {
    const band = () => uitVak(new THREE.PlaneGeometry(MAAT.breed, BANDEN.hoog), BAND);
    const y = onder + BANDEN.hoog / 2;
    return [band().translate(0, y, voor + 2 * LOS_M), band().rotateY(Math.PI).translate(0, y, MAAT.achter - 2 * LOS_M)];
  });
  const sleutels = [-1, 1].map((kant) =>
    uitVak(new THREE.PlaneGeometry(SLEUTEL_B, (SLEUTEL_B * SLEUTEL[3]) / SLEUTEL[2]), SLEUTEL)
      .rotateY((kant * Math.PI) / 2)
      .translate(kant * (MAAT.breed / 2 + LOS_M), SLEUTEL_Y, MAAT.achter + MAAT.kastDiep / 2));
  const sticker = uitVak(new THREE.CircleGeometry(STICKER_R, 72), STICKER)
    .rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, VLOER_M, STICKER_Z);
  return [...banden, ...sleutels, sticker];
}

/** Eén materiaal voor alle opdruk, in hetzelfde licht als de rest van het station. */
export function maakOpdrukstof({ materialen }: Pick<Bouwplaats, 'materialen'>) {
  const map = new THREE.CanvasTexture(tekenvel(...VEL, tekenAlles));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  laatTekeningLos(map);
  // Ligt vlak op de vloer en op de kast: iets naar voren, zodat het niet flikkert.
  const vlakErop = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  return metBinnenlicht(new THREE.MeshStandardMaterial({ map, roughness: 0.32, ...vlakErop }), materialen.licht);
}
