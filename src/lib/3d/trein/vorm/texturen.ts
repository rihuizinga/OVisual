import * as THREE from 'three';
import { maakLakbeeld, maakOnderstelbeeld, type Randbeeld } from '../lak/lakbeeld';
import { RANDBEREIK, type Lakranden } from '../lak/lakshader';
import { maakStickerblad } from '../lak/stickers';
import type { Teken } from '../lak/tekens';
import { isGlaskleur } from '../plan/lees';
import { hoekstraal, randafstand } from '../plan/ramen';
import type { Treinplan, Vlak } from '../plan/typen';
import { PIXELS_PER_METER, type Treinvorm } from '../treinvorm';

export interface Gebundeld {
  /** Voor wie ver weg staat. */
  verte: THREE.Texture;
  /** Van dichtbij: per vakje de lijn en de twee kleuren, zie `maakRandcellen`. */
  randen: Lakranden;
}

export interface Huidtexturen {
  lak: Gebundeld;
  /** Logo, cijfers en plaatjes: het blad, en per tekening waar ze zitten. */
  stickers: THREE.Texture;
  tekens: Teken[][];
  /** Afstand tot ramen en deuren, en de ruwheid; zie `maakMasker`. */
  masker: THREE.Texture;
  onderstel: Gebundeld;
  /** Per tekening waar hij in de texturen staat. */
  vakken: Textuurvak[];
}

/** Breedte en hoogte van een tekening als deel van de textuur, en waar hij van onder begint. */
export interface Textuurvak {
  breed: number;
  hoog: number;
  onder: number;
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

/** Vervaagt de ruwheid in één richting; op de helft tussen glas en lak loopt dan een vloeiende rand, zie `GLANS`. */
function vervaag(masker: Uint8Array, sprong: number) {
  const bron = Uint8Array.from({ length: masker.length / 4 }, (_, i) => masker[i * 4 + 1]!);
  const ver = 3 * sprong;
  for (let i = ver; i < bron.length - ver; i++) {
    let som = 0;
    for (let k = -ver; k <= ver; k += sprong) som += bron[i + k]!;
    masker[i * 4 + 1] = som / 7;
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
  vervaag(masker, 1);
  vervaag(masker, breed);
  const maat: [number, number] = [breed, hoog];
  const ruiten = [...plan.ramen, ...plan.deuren.flatMap((deur) => deur.ruiten)];
  for (const ruit of ruiten) afstandskaart(masker, maat, 0, ruit, hoekstraal(ruit));
  for (const deur of plan.deuren) {
    afstandskaart(masker, maat, 2, deur, 0);
    const midden = (deur.van + deur.tot) / 2;
    if (deur.bladen === 2) afstandskaart(masker, maat, 3, { ...deur, van: midden, tot: midden }, 0);
  }
  return { data: masker, breed, hoog };
}

interface Beeldvak {
  breed: number;
  hoog: number;
  data: Uint8Array;
}

/** Beelden boven elkaar in één textuur, het laatste onderaan; `omlaag` als hun eerste rij de bovenste is. */
function stapelBeelden(beelden: Beeldvak[], omlaag: boolean): THREE.DataTexture {
  const breed = Math.max(...beelden.map((een) => een.breed));
  const data = new Uint8Array(breed * beelden.reduce((som, een) => som + een.hoog, 0) * 4);
  let rij = 0;
  for (const een of [...beelden].reverse()) {
    for (let y = 0; y < een.hoog; y++, rij++) {
      const van = (omlaag ? een.hoog - 1 - y : y) * een.breed * 4;
      data.set(een.data.subarray(van, van + een.breed * 4), rij * breed * 4);
    }
  }
  const textuur = new THREE.DataTexture(data, breed, rij);
  textuur.needsUpdate = true;
  return textuur;
}

function vervloei(textuur: THREE.DataTexture): THREE.DataTexture {
  [textuur.minFilter, textuur.magFilter, textuur.generateMipmaps] = [THREE.LinearMipmapLinearFilter, THREE.LinearFilter, true];
  textuur.anisotropy = 8;
  return textuur;
}

function inKleur(textuur: THREE.DataTexture): THREE.DataTexture {
  textuur.colorSpace = THREE.SRGBColorSpace;
  return textuur;
}

/** Van een reeks tekeningen naar texturen: voor dichtbij en voor veraf. */
function bundel(beelden: Randbeeld[]): Gebundeld {
  const cellen = (kant: 'voor' | 'achter') =>
    inKleur(stapelBeelden(beelden.map(({ cellen: { breed, hoog, [kant]: data } }) => ({ breed, hoog, data })), true));
  const verte = inKleur(vervloei(stapelBeelden(beelden.map((een) => een.verte), true)));
  return { verte, randen: { voor: cellen('voor'), achter: cellen('achter') } };
}

interface Tekening {
  pixels: ImageData;
  vorm: Treinvorm;
  plan: Treinplan;
}

/** Alle tekeningen van een trein samen, zodat ook een gekoppelde trein zijn buitenkant in één keer tekent. */
export function maakHuidtexturen(tekeningen: readonly Tekening[]): Huidtexturen {
  const lakken = tekeningen.map(({ pixels, vorm, plan }) => maakLakbeeld(pixels, vorm, plan));
  const beelden = tekeningen.map(({ pixels }) => pixels);
  const totaal = beelden.reduce((som, { height }) => som + height, 0);
  const breedste = Math.max(...beelden.map(({ width }) => width));
  let onder = 1;
  const vakken = beelden.map(({ width, height }) => {
    onder -= height / totaal;
    return { breed: width / breedste, hoog: height / totaal, onder };
  });
  return {
    lak: bundel(lakken), onderstel: bundel(tekeningen.map(({ pixels, vorm }) => maakOnderstelbeeld(pixels, vorm))), vakken,
    masker: vervloei(stapelBeelden(tekeningen.map(({ pixels, plan }) => maakMasker(pixels, plan)), false)),
    tekens: lakken.map(({ tekens }) => tekens),
    stickers: maakStickerblad(),
  };
}
