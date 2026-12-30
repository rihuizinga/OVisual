import { isGlaskleur, type Pixels } from '../plan/lees';
import { hoekstraal, randafstand } from '../plan/ramen';
import type { Treinplan, Vlak } from '../plan/typen';
import { PIXELS_PER_METER, type Treinvorm } from '../treinvorm';
import { maakLakbeeld, maakOnderstelbeeld, type Lakbeeld, type Randbeeld } from './lakbeeld';
import { RANDBEREIK } from './lakshader';
import { FIJN, type Fijnheid } from './randcellen';

/** Wat er nodig is om de buitenkant uit te rekenen; alles is te kopiëren naar een werker. */
export interface Tekening {
  pixels: Pixels;
  vorm: Treinvorm;
  plan: Treinplan;
  /** Zie `Fijnheid`; ook het masker heeft zoveel punten per punt van de tekening. */
  fijn?: Fijnheid;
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

/** Vult een kanaal met de afstand tot een ronde opening: 128 is de rand, hoger is binnen. De randen blijven zo ook van dichtbij glad. */
function afstandskaart(data: Uint8Array, [breed, hoog, schaal]: [number, number, number], kanaal: number, vlak: Vlak, straal: number) {
  const [x0, x1] = [vlak.van - RANDBEREIK, vlak.tot + RANDBEREIK].map((langs) => Math.round(langs * schaal)) as [number, number];
  const [y0, y1] = [vlak.onder - RANDBEREIK, vlak.boven + RANDBEREIK].map((h) => Math.round(h * schaal)) as [number, number];
  for (let y = Math.max(0, y0); y < Math.min(hoog, y1); y++) {
    for (let x = Math.max(0, x0); x < Math.min(breed, x1); x++) {
      const af = randafstand(vlak, straal, (x + 0.5) / schaal, (y + 0.5) / schaal);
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
function maakMasker({ width, height, data }: Pixels, plan: Treinplan, fijn: Fijnheid): Huidbeelden['masker'] {
  const [breed, hoog] = [width * fijn, height * fijn];
  const masker = new Uint8Array(breed * hoog * 4);
  for (let i = 0; i < breed * hoog; i++) {
    // Het masker loopt van onder naar boven, de tekening van boven naar onder.
    const van = ((height - 1 - Math.floor(Math.floor(i / breed) / fijn)) * width + Math.floor((i % breed) / fijn)) * 4;
    masker[i * 4 + 1] = isGlaskleur(data[van]!, data[van + 1]!, data[van + 2]!) ? 25 : 145;
  }
  vervaag(masker, 1);
  vervaag(masker, breed);
  const maat: [number, number, number] = [breed, hoog, fijn * PIXELS_PER_METER];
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
export function rekenHuid({ pixels, vorm, plan, fijn = FIJN }: Tekening): Huidbeelden {
  return {
    breed: pixels.width, hoog: pixels.height,
    lak: maakLakbeeld(pixels, vorm, plan, fijn), onderstel: maakOnderstelbeeld(pixels, vorm, fijn), masker: maakMasker(pixels, plan, fijn),
  };
}
