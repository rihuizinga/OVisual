import * as THREE from 'three';
import { laatTekeningLos } from '../licht/zuinig';
import type { Treinvorm } from './treinvorm';

const MAX_BREEDTE = 4096;

export interface Treintexturen {
  /** Zijkant zonder doorzichtige delen, met donker glas. */
  bak: THREE.Texture;
  /** Glanzend waar glas zit, matter op de lak. */
  ruwheid: THREE.Texture;
  /** Warm licht achter de ramen. */
  licht: THREE.Texture;
  /** Onderstel met doorzichtige achtergrond. */
  onderstel: THREE.Texture;
}

export function maakCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, stift: canvas.getContext('2d', { willReadFrequently: true })! };
}

export async function laadPixels(url: string): Promise<ImageData> {
  const antwoord = await fetch(url);
  if (!antwoord.ok) throw new Error('Treinbeeld ontbreekt');
  const beeld = await createImageBitmap(await antwoord.blob());
  const { stift } = maakCanvas(beeld.width, beeld.height);
  stift.drawImage(beeld, 0, 0);
  return stift.getImageData(0, 0, beeld.width, beeld.height);
}

/** NS tekent glas in neutraal lichtgrijs. */
function isGlas(r: number, g: number, b: number): boolean {
  return r >= 160 && r <= 205 && Math.abs(r - g) < 5 && Math.abs(g - b) < 5;
}

function naarTextuur(pixels: ImageData, kleur: boolean): THREE.Texture {
  const bron = maakCanvas(pixels.width, pixels.height);
  bron.stift.putImageData(pixels, 0, 0);
  const schaal = Math.min(3, MAX_BREEDTE / pixels.width);
  const groot = maakCanvas(Math.round(pixels.width * schaal), Math.round(pixels.height * schaal));
  groot.stift.imageSmoothingQuality = 'high';
  groot.stift.drawImage(bron.canvas, 0, 0, groot.canvas.width, groot.canvas.height);
  const textuur = new THREE.CanvasTexture(groot.canvas);
  if (kleur) textuur.colorSpace = THREE.SRGBColorSpace;
  textuur.anisotropy = 8;
  laatTekeningLos(textuur);
  return textuur;
}

export function maakTreintexturen(pixels: ImageData, vorm: Treinvorm): Treintexturen {
  const { width, height, data } = pixels;
  const bak = new ImageData(width, height);
  const ruw = new ImageData(width, height);
  const licht = new ImageData(width, height);
  for (let x = 0; x < width; x++) {
    const [top, bodem] = [vorm.boven[x]!, vorm.onder[x]!];
    for (let y = 0; y < height; y++) {
      // Buiten de omtrek loopt de randkleur door, zodat er geen gaten in de lak komen.
      const van = (Math.max(top + 1, Math.min(bodem - 1, y)) * width + x) * 4;
      const naar = (y * width + x) * 4;
      const [r, g, b] = [data[van]!, data[van + 1]!, data[van + 2]!];
      const glas = y > top + 8 && isGlas(r, g, b);
      bak.data.set(glas ? [38, 50, 60, 255] : [r, g, b, 255], naar);
      licht.data.set(glas ? [255, 206, 140, 255] : [0, 0, 0, 255], naar);
      const waarde = glas ? 20 : 105;
      ruw.data.set([waarde, waarde, waarde, 255], naar);
    }
  }
  return {
    bak: naarTextuur(bak, true),
    ruwheid: naarTextuur(ruw, false),
    licht: naarTextuur(licht, true),
    onderstel: naarTextuur(pixels, true),
  };
}
