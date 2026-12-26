import { isGlaskleur, type Pixels } from '../plan/lees';
import { hoekstraal, randafstand } from '../plan/ramen';
import type { Treinplan, Vlak } from '../plan/typen';
import { PIXELS_PER_METER, type Treinvorm } from '../treinvorm';
import { maakLakbeeld, maakOnderstelbeeld, type Lakbeeld, type Randbeeld } from './lakbeeld';
import { RANDBEREIK } from './lakshader';

/** Wat er nodig is om de buitenkant uit te rekenen; alles is te kopiëren naar een werker. */
export interface Tekening {
  pixels: Pixels;
  vorm: Treinvorm;
  plan: Treinplan;
}

/** Alle beelden voor de buitenkant van één treindeel. */
export interface Huidbeelden {
  /** Maten van de tekening, in punten. */
  breed: number;
  hoog: number;
  lak: Lakbeeld;
  onderstel: Randbeeld;
  masker: { breed: number; hoog: number; data: Uint8Array<ArrayBuffer> };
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
function maakMasker({ width, height, data }: Pixels, plan: Treinplan): Huidbeelden['masker'] {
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

/** Rekent de hele buitenkant uit. Duurt lang; gebruik in beeld `rekenHuiden`, dat dit op de achtergrond doet. */
export function rekenHuid({ pixels, vorm, plan }: Tekening): Huidbeelden {
  return {
    breed: pixels.width, hoog: pixels.height,
    lak: maakLakbeeld(pixels, vorm, plan), onderstel: maakOnderstelbeeld(pixels, vorm), masker: maakMasker(pixels, plan),
  };
}
