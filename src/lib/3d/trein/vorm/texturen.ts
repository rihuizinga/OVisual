import * as THREE from 'three';
import { isGlaskleur, type Pixels, type Rechthoek } from '../plan/lees';
import { hoekstraal, randafstand } from '../plan/ramen';
import type { Treinplan, Vlak } from '../plan/typen';
import { maakCanvas } from '../treinTextuur';
import { PIXELS_PER_METER, type Treinvorm } from '../treinvorm';
import { RANDBEREIK } from './shaders';

export interface Huidtexturen {
  /** Boven de rechterkant, onder de linkerkant met logo en cijfers weer leesbaar. */
  lak: THREE.Texture;
  /** Afstand tot ramen en deuren, en de ruwheid; zie `maakMasker`. */
  masker: THREE.Texture;
  onderstel: THREE.Texture;
  /** Per tekening waar hij in de texturen staat. */
  vakken: Textuurvak[];
}

/** Breedte en hoogte van een tekening als deel van de textuur, en waar hij van onder begint. */
export interface Textuurvak {
  breed: number;
  hoog: number;
  onder: number;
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

/** Glas, of de getekende lijst eromheen: grijs of zwart, met een donkere mengkleur op de rand van de lak. */
const isLijst = (r: number, g: number, b: number) => {
  const hoogste = Math.max(r, g, b);
  return hoogste < 135 || (hoogste < 224 && hoogste - Math.min(r, g, b) < 26);
};

/**
 * De tekening heeft trapjes in de hoeken van elke ruit. We halen ruit en lijst weg uit de lak; het materiaal tekent er daarna
 * een gladde ronde opening met een rubberen rand voor in de plaats.
 */
function wisRuiten({ width, height, data }: ImageData, ruiten: Vlak[]) {
  const lijst = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    return isLijst(data[i]!, data[i + 1]!, data[i + 2]!);
  };
  for (const ruit of ruiten) {
    const { x0, x1, y0, y1 } = naarPixels(ruit, height);
    const midden = Math.floor((x0 + x1) / 2);
    // Zit er een donker vlak boven het raam, zoals een bestemmingsbord, dan blijft dat staan.
    const [top, bodem] = [lijst(midden, y0 - 4) ? y0 : y0 - 3, lijst(midden, y1 + 3) ? y1 : y1 + 3];
    for (let y = Math.max(0, top); y < Math.min(height, bodem); y++) {
      const zoek = (van: number, stap: number) => {
        for (let k = 0; k < 9; k++) if (!lijst(van + k * stap, y)) return van + k * stap;
        return null;
      };
      const [links, rechts] = [zoek(x0 - 1, -1), zoek(x1, 1)];
      const over = links ?? rechts;
      if (over === null) continue;
      const tinten = [links ?? over, rechts ?? over].map((x) => data.slice((y * width + x) * 4, (y * width + x) * 4 + 4));
      for (let x = Math.max(0, x0 - 3); x < Math.min(width, x1 + 3); x++) {
        if (lijst(x, y)) data.set(tinten[x < midden ? 0 : 1]!, (y * width + x) * 4);
      }
    }
  }
}

/** Zoveel punten per meter heeft het masker; de randen zijn afstanden en blijven dus ook van dichtbij glad. */
const MASKERSCHAAL = 2 * PIXELS_PER_METER;

/** Vult een kanaal met de afstand tot een ronde opening: 128 is de rand, hoger is binnen. */
function afstandskaart(data: Uint8Array, [breed, hoog]: [number, number], kanaal: number, vlak: Vlak, straal: number) {
  const [x0, x1] = [vlak.van - RANDBEREIK, vlak.tot + RANDBEREIK].map((langs) => Math.round(langs * MASKERSCHAAL)) as [number, number];
  const [y0, y1] = [vlak.onder - RANDBEREIK, vlak.boven + RANDBEREIK].map((h) => Math.round(h * MASKERSCHAAL)) as [number, number];
  for (let y = Math.max(0, y0); y < Math.min(hoog, y1); y++) {
    for (let x = Math.max(0, x0); x < Math.min(breed, x1); x++) {
      const af = randafstand(vlak, straal, (x + 0.5) / MASKERSCHAAL, (y + 0.5) / MASKERSCHAAL);
      const i = (y * breed + x) * 4 + kanaal;
      data[i] = Math.max(data[i]!, Math.min(255, Math.max(0, Math.round(127.5 * (1 - af / RANDBEREIK)))));
    }
  }
}

/** Rood: afstand tot een ruit. Groen: ruwheid. Blauw: afstand tot een deuropening. Alfa: afstand tot de naad tussen twee deurbladen. */
function maakMasker({ width, height, data }: ImageData, plan: Treinplan) {
  const [breed, hoog] = [width * 2, height * 2];
  const masker = new Uint8Array(breed * hoog * 4);
  for (let i = 0; i < breed * hoog; i++) {
    // Het masker loopt van onder naar boven, de tekening van boven naar onder.
    const van = ((height - 1 - (Math.floor(i / breed) >> 1)) * width + ((i % breed) >> 1)) * 4;
    masker[i * 4 + 1] = isGlaskleur(data[van]!, data[van + 1]!, data[van + 2]!) ? 25 : 145;
  }
  const maat: [number, number] = [breed, hoog];
  const ruiten = [...plan.ramen, ...plan.deuren.flatMap((deur) => deur.ruiten)];
  for (const ruit of ruiten) afstandskaart(masker, maat, 0, ruit, hoekstraal(ruit));
  for (const deur of plan.deuren) {
    afstandskaart(masker, maat, 2, deur, 0);
    const midden = (deur.van + deur.tot) / 2;
    if (deur.bladen === 2) afstandskaart(masker, maat, 3, { ...deur, van: midden, tot: midden }, 0);
  }
  return { masker, breed, hoog };
}

/** Maskers boven elkaar in één textuur; het laatste onderaan, net als bij `stapel`. */
function stapelMaskers(maskers: ReturnType<typeof maakMasker>[]): THREE.Texture {
  const breed = Math.max(...maskers.map((een) => een.breed));
  const data = new Uint8Array(breed * maskers.reduce((som, een) => som + een.hoog, 0) * 4);
  let rij = 0;
  for (const een of [...maskers].reverse()) {
    for (let y = 0; y < een.hoog; y++, rij++) data.set(een.masker.subarray(y * een.breed * 4, (y + 1) * een.breed * 4), rij * breed * 4);
  }
  const textuur = new THREE.DataTexture(data, breed, rij);
  [textuur.minFilter, textuur.magFilter, textuur.generateMipmaps] = [THREE.LinearMipmapLinearFilter, THREE.LinearFilter, true];
  textuur.anisotropy = 8;
  textuur.needsUpdate = true;
  return textuur;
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

/** Tekeningen onder elkaar in één textuur, twee keer vergroot; ook de langste blijft dan binnen wat elke telefoon aankan. */
function stapel(helften: ImageData[]): THREE.Texture {
  const groot = helften.map(verdubbel);
  const { canvas, stift } = maakCanvas(Math.max(...groot.map(({ width }) => width)), groot.reduce((som, { height }) => som + height, 0));
  let top = 0;
  for (const helft of groot) {
    stift.putImageData(helft, 0, top);
    top += helft.height;
  }
  const textuur = new THREE.CanvasTexture(canvas);
  textuur.colorSpace = THREE.SRGBColorSpace;
  textuur.anisotropy = 8;
  return textuur;
}

interface Tekening {
  pixels: ImageData;
  vorm: Treinvorm;
  plan: Treinplan;
}

/** Alle tekeningen van een trein samen, zodat ook een gekoppelde trein zijn buitenkant in één keer tekent. */
export function maakHuidtexturen(tekeningen: readonly Tekening[]): Huidtexturen {
  const lakken = tekeningen.map(({ pixels, vorm, plan }) => {
    const lak = vulRanden(pixels, vorm);
    dempKnoppen(lak, plan);
    wisRuiten(lak, [...plan.ramen, ...plan.deuren.flatMap((deur) => deur.ruiten)]);
    return lak;
  });
  const zijkanten = stapel(lakken.flatMap((lak) => [lak, maakLinkerkant(lak)]));
  zijkanten.channel = 1;
  const beelden = tekeningen.map(({ pixels }) => pixels);
  const totaal = beelden.reduce((som, { height }) => som + height, 0);
  const breedste = Math.max(...beelden.map(({ width }) => width));
  let onder = 1;
  const vakken = beelden.map(({ width, height }) => {
    onder -= height / totaal;
    return { breed: width / breedste, hoog: height / totaal, onder };
  });
  return {
    lak: zijkanten, onderstel: stapel(beelden), vakken,
    masker: stapelMaskers(tekeningen.map(({ pixels, plan }) => maakMasker(pixels, plan))),
  };
}
