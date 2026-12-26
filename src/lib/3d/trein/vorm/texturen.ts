import * as THREE from 'three';
import { isGlaskleur, type Pixels, type Rechthoek } from '../plan/lees';
import type { Treinplan, Vlak } from '../plan/typen';
import { maakCanvas } from '../treinTextuur';
import { PIXELS_PER_METER, type Treinvorm } from '../treinvorm';

const MAX_BREEDTE = 8192;

export interface Huidtexturen {
  /** Boven de rechterkant, onder de linkerkant met logo en cijfers weer leesbaar. */
  lak: THREE.Texture;
  /** Rood: glas. Groen: ruwheid. Blauw: deuropening. */
  masker: THREE.Texture;
  onderstel: THREE.Texture;
}

const naarPixels = ({ van, tot, onder, boven }: Vlak, hoogte: number): Rechthoek => ({
  x0: Math.round(van * PIXELS_PER_METER), x1: Math.round(tot * PIXELS_PER_METER),
  y0: Math.round(hoogte - boven * PIXELS_PER_METER), y1: Math.round(hoogte - onder * PIXELS_PER_METER),
});

/** Zoekt losse tekens van één kleur, zoals het NS-logo en de klassecijfers. */
function vindTekens({ width, height, data }: Pixels): Rechthoek[] {
  const soort = new Uint8Array(width * height);
  for (let i = 0; i < soort.length; i++) {
    const [r, g, b, a] = [data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!, data[i * 4 + 3]!];
    if (a > 128) soort[i] = Math.min(r, g, b) > 195 ? 1 : b > r + 60 && r < 110 ? 2 : 0;
  }
  const uit: Rechthoek[] = [];
  for (let i = 0; i < soort.length; i++) {
    const s = soort[i];
    if (!s) continue;
    const vlek = { x0: width, x1: 0, y0: height, y1: 0 };
    const rij = [i];
    soort[i] = 0;
    while (rij.length) {
      const plek = rij.pop()!;
      const [x, y] = [plek % width, Math.floor(plek / width)];
      vlek.x0 = Math.min(vlek.x0, x);
      vlek.x1 = Math.max(vlek.x1, x + 1);
      vlek.y0 = Math.min(vlek.y0, y);
      vlek.y1 = Math.max(vlek.y1, y + 1);
      for (const buur of [-width, 0, width].flatMap((rijtje) => [plek + rijtje - 1, plek + rijtje, plek + rijtje + 1])) {
        if (soort[buur] !== s) continue;
        soort[buur] = 0;
        rij.push(buur);
      }
    }
    const [breed, hoog] = [vlek.x1 - vlek.x0, vlek.y1 - vlek.y0];
    const logo = s === 2 && breed > 14 && breed < 34 && hoog > 6 && hoog < 14;
    const cijfer = s === 1 && breed > 2 && breed < 9 && hoog > 5 && hoog < 12;
    if (logo || cijfer) uit.push(vlek);
  }
  return uit;
}

/** De linkerkant zie je gespiegeld; draai alleen de tekens om, zodat ramen en deuren op hun plek blijven. */
function maakLinkerkant(bron: ImageData): ImageData {
  const uit = new ImageData(new Uint8ClampedArray(bron.data), bron.width, bron.height);
  for (const { x0, x1, y0, y1 } of vindTekens(bron)) {
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const [van, naar] = [(y * bron.width + x) * 4, (y * bron.width + x0 + x1 - 1 - x) * 4];
        uit.data.set(bron.data.subarray(van, van + 4), naar);
      }
    }
  }
  return uit;
}

/** De deurknoppen zijn in de tekening bijna wit en schitteren in de zon; als grijze knop blijven ze leesbaar. */
function dempKnoppen({ width, height, data }: ImageData, { deuren }: Treinplan) {
  for (const deur of deuren.filter(({ bladen }) => bladen === 2)) {
    const { x0, x1, y0, y1 } = naarPixels({ ...deur, onder: deur.onder + 0.5, boven: deur.boven - 0.5 }, height);
    const naad = Math.round((x0 + x1) / 2);
    for (let y = y0; y < y1; y++) {
      for (let x = naad - 5; x <= naad + 5; x++) {
        const i = (y * width + x) * 4;
        const licht = Math.min(data[i]!, data[i + 1]!) > 60 && data[i + 2]! > 120;
        if (licht) for (let k = 0; k < 3; k++) data[i + k] = data[i + k]! * 0.5;
      }
    }
  }
}

/** Buiten de omtrek loopt de randkleur door, zodat er geen gaten in de lak komen. */
function vulRanden({ width, height, data }: ImageData, vorm: Treinvorm): ImageData {
  const lak = new ImageData(width, height);
  for (let x = 0; x < width; x++) {
    const [top, bodem] = [vorm.boven[x]!, vorm.onder[x]!];
    for (let y = 0; y < height; y++) {
      const van = (Math.max(top + 1, Math.min(bodem - 1, y)) * width + x) * 4;
      const [r, g, b] = [data[van]!, data[van + 1]!, data[van + 2]!];
      const cabineglas = y > top + 8 && isGlaskleur(r, g, b);
      lak.data.set(cabineglas ? [30, 38, 46, 255] : [r, g, b, 255], (y * width + x) * 4);
    }
  }
  return lak;
}

function maakMasker({ width, height, data }: ImageData, plan: Treinplan): ImageData {
  const masker = new ImageData(width, height);
  for (let i = 0; i < width * height; i++) {
    const glas = isGlaskleur(data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!);
    masker.data.set([0, glas ? 25 : 145, 0, 255], i * 4);
  }
  const kleurIn = (vlak: Vlak, kanaal: 0 | 2, telt: (i: number) => boolean) => {
    const { x0, x1, y0, y1 } = naarPixels(vlak, height);
    for (let y = Math.max(0, y0); y < Math.min(height, y1); y++) {
      for (let x = x0; x < x1; x++) if (telt((y * width + x) * 4)) masker.data[(y * width + x) * 4 + kanaal] = 255;
    }
  };
  const isRuit = (i: number) => isGlaskleur(data[i]!, data[i + 1]!, data[i + 2]!);
  for (const raam of plan.ramen) kleurIn(raam, 0, isRuit);
  for (const deur of plan.deuren) {
    kleurIn(deur, 2, () => true);
    // De ruit in het deurblad is zelf ook doorzichtig; de kruin van de deur niet.
    kleurIn({ ...deur, onder: deur.onder + 0.5, boven: deur.boven - 0.12 }, 0, isRuit);
  }
  return masker;
}

/** Verdubbelt een tekening zonder te vervagen: schuine lijnen worden glad, vlakken blijven scherp (EPX). */
export function verdubbel({ width, height, data }: ImageData): ImageData {
  const bron = new Uint32Array(data.buffer, data.byteOffset, width * height);
  const uit = new Uint32Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = bron[y * width + x]!;
      const boven = y > 0 ? bron[(y - 1) * width + x]! : p;
      const onder = y < height - 1 ? bron[(y + 1) * width + x]! : p;
      const links = x > 0 ? bron[y * width + x - 1]! : p;
      const rechts = x < width - 1 ? bron[y * width + x + 1]! : p;
      const naar = y * 4 * width + x * 2;
      uit[naar] = links === boven && links !== onder && boven !== rechts ? boven : p;
      uit[naar + 1] = boven === rechts && boven !== links && rechts !== onder ? rechts : p;
      uit[naar + width * 2] = onder === links && onder !== rechts && links !== boven ? links : p;
      uit[naar + width * 2 + 1] = rechts === onder && rechts !== boven && onder !== links ? onder : p;
    }
  }
  return new ImageData(new Uint8ClampedArray(uit.buffer), width * 2, height * 2);
}

/** Tekeningen onder elkaar in één textuur, twee keer vergroot als dat op elke telefoon past. */
function stapel(helften: ImageData[], kleur: boolean): THREE.Texture {
  const groot = helften.map((helft) => (helft.width * 2 <= MAX_BREEDTE ? verdubbel(helft) : helft));
  const { width, height } = groot[0]!;
  const { canvas, stift } = maakCanvas(width, height * groot.length);
  groot.forEach((helft, i) => stift.putImageData(helft, 0, i * height));
  const textuur = new THREE.CanvasTexture(canvas);
  if (kleur) textuur.colorSpace = THREE.SRGBColorSpace;
  textuur.anisotropy = 8;
  return textuur;
}

export function maakHuidtexturen(pixels: ImageData, vorm: Treinvorm, plan: Treinplan): Huidtexturen {
  const lak = vulRanden(pixels, vorm);
  dempKnoppen(lak, plan);
  const zijkanten = stapel([lak, maakLinkerkant(lak)], true);
  zijkanten.channel = 1;
  return { lak: zijkanten, masker: stapel([maakMasker(pixels, plan)], false), onderstel: stapel([pixels], true) };
}
