import { isGlaskleur, type Pixels, type Rechthoek } from '../plan/lees';
import type { Treinplan, Vlak } from '../plan/typen';
import { PIXELS_PER_METER, type Treinvorm } from '../treinvorm';
import { maakKleurvlakken, type Kleurvlakken } from './kleurvlakken';
import { ontroest, zonderBak } from './bijwerken';
import { FIJN, LEEG, maakRandcellen, maakVerteBeeld, type Fijnheid, type Randcellen } from './randcellen';
import { vindRandlijnen } from './randlijnen';
import { maakLakkeuring, vindTekens, type Gevonden } from './tekens';

export interface Randbeeld {
  cellen: Randcellen;
  /** Eén kleur per punt, voor wie ver weg staat. */
  verte: { breed: number; hoog: number; data: Uint8Array };
}

export type Lakbeeld = Randbeeld & Pick<Gevonden, 'tekens'>;

const naarPixels = ({ van, tot, onder, boven }: Vlak, hoogte: number): Rechthoek => ({
  x0: Math.round(van * PIXELS_PER_METER), x1: Math.round(tot * PIXELS_PER_METER),
  y0: Math.round(hoogte - boven * PIXELS_PER_METER), y1: Math.round(hoogte - onder * PIXELS_PER_METER),
});

/** Een bestemmingsbord dat uit staat. */
const SCHERM = [0, 0, 0, 255];

/** De cabineramen van de nieuwste sprinter zijn donkerder getekend; bij de reizigers is deze kleur gewoon grijs. */
const isDonkerGlas = (r: number, g: number, b: number) => r >= 147 && r < 160 && Math.max(r, g, b) - Math.min(r, g, b) < 5;

/** Buiten de omtrek loopt de randkleur door, zodat er geen gaten in de lak komen. */
function vulRanden({ width, height, data }: Pixels, vorm: Treinvorm, [voor, achter]: readonly [number, number]): Pixels {
  const lak = { width, height, data: new Uint8ClampedArray(width * height * 4) };
  const isGlas = (i: number) => {
    const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!];
    return isGlaskleur(r, g, b) || isDonkerGlas(r, g, b);
  };
  for (let x = 0; x < width; x++) {
    const [top, bodem] = [vorm.boven[x]!, vorm.onder[x]!];
    for (let y = 0; y < height; y++) {
      const van = (Math.max(top + 1, Math.min(bodem - 1, y)) * width + x) * 4;
      const [r, g, b] = [data[van]!, data[van + 1]!, data[van + 2]!];
      // Vlak onder de rand kan het ook een grijs of wit dak zijn; glas zit daar qua helderheid tussenin.
      const kanGlas = y > top + 8 || (g > 160 && g < 226);
      // Een smalle lichte streep is geen raam maar een handgreep.
      const inCabine = x < voor || x > achter;
      const cabineglas = inCabine && kanGlas && isGlas(van) && (isGlas(van - 8) || isGlas(van + 8));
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

/** Haalt ruit en lijst weg uit de lak; het materiaal tekent er een ronde opening met een rubberen rand voor in de plaats. */
function wisRuiten({ width, height, data }: Pixels, ruiten: Vlak[]) {
  const lijst = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    return isLijst(data[i]!, data[i + 1]!, data[i + 2]!);
  };
  for (const ruit of ruiten) {
    const { x0, x1, y0, y1 } = naarPixels(ruit, height);
    const midden = Math.floor((x0 + x1) / 2);
    // Zit er een donker vlak boven het raam, zoals een bestemmingsbord, dan blijft dat staan.
    const [top, bodem] = [lijst(midden, y0 - 4) ? y0 - 2 : y0 - 3, lijst(midden, y1 + 3) ? y1 : y1 + 3];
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

/** De getekende zwarte lijn om een deur en langs de naad gaat weg; daar tekent het materiaal zelf rubber. */
function wisDeurlijnen(tekening: Pixels, { deuren }: Treinplan) {
  const { width, height, data } = tekening;
  const isLak = maakLakkeuring(tekening);
  const kleur = (x: number, y: number) => (y * width + x) * 4;
  const lijst = (i: number) => isLijst(data[i]!, data[i + 1]!, data[i + 2]!) || !isLak(i / 4);
  for (const deur of deuren) {
    const { x0, x1, y0, y1 } = naarPixels(deur, height);
    let vorige = -1;
    // Van onder naar boven, zodat de lijn boven de deur de kleur van het blad eronder krijgt.
    for (let y = y1; y >= y0 - 2; y--) {
      const lak: number[] = [];
      for (let x = x0 + 2; x < x1 - 2; x++) if (!lijst(kleur(x, y))) lak.push(x);
      if (lak.length < (x1 - x0) / 3) {
        // De grijze plaat onderaan blijft; een lijn bovenaan niet.
        if (vorige < 0 || y > (y0 + y1) / 2) continue;
        for (let x = x0; x < x1; x++) data.copyWithin(kleur(x, y), kleur(x, vorige), kleur(x, vorige) + 4);
        continue;
      }
      for (let x = x0; x < x1; x++) {
        if (!lijst(kleur(x, y))) continue;
        const bron = kleur(lak.reduce((beste, een) => (Math.abs(een - x) < Math.abs(beste - x) ? een : beste)), y);
        data.copyWithin(kleur(x, y), bron, bron + 4);
      }
      vorige = y;
    }
  }
}

/** Een oranje letter op een grijs bordje: donker goud met vlakbij donkergrijs. */
function isBordletter(data: Uint8ClampedArray, i: number, width: number): boolean {
  const isGoud = data[i]! > 130 && data[i]! < 175 && data[i]! - data[i + 2]! > 100;
  const grijs = (plek: number) => data[plek]! < 110 && data[plek]! > 60 && Math.abs(data[plek]! - data[plek + 2]!) < 6;
  return isGoud && [-width * 4 * 2, width * 4 * 2, -width * 4, width * 4].filter((stap) => grijs(i + stap)).length > 1;
}

/** Een wit bestemmingsbordje boven een raam wordt een donker scherm: wat erop stond, klopt niet voor deze rit. */
function doofBorden({ width, height, data }: Pixels, ramen: Vlak[]) {
  const wit = (i: number) => Math.min(data[i]!, data[i + 1]!, data[i + 2]!) > 236;
  for (let i = 0; i < data.length; i += 4) if (isBordletter(data, i, width)) data.set(SCHERM, i);
  for (const raam of ramen) {
    const { x0, x1, y0 } = naarPixels(raam, height);
    for (let y = y0 - 9; y < y0 - 1; y++) {
      const [begin, eind] = [(y * width + x0) * 4, (y * width + x1) * 4];
      let [van, tot] = [begin, eind];
      while (van < eind && !wit(van)) van += 4;
      while (tot > van && !wit(tot - 4)) tot -= 4;
      if (tot - van < 40 || tot - van > 120) continue;
      for (let i = van; i < tot; i += 4) data.set(SCHERM, i);
    }
  }
}

/** Het stuk van elk deurblad onder de ruit, waar een plaatje van een fiets of rolstoel kan staan. */
function onderDeRuit({ deuren }: Treinplan, hoogte: number): Rechthoek[] {
  return deuren.flatMap((deur) => deur.ruiten.map((ruit) => {
    const { x0, x1, y1 } = naarPixels(ruit, hoogte);
    return { x0: x0 - 1, x1: x1 + 1, y0: y1 + 4, y1: Math.round(hoogte - (deur.onder + 0.1) * PIXELS_PER_METER) };
  }));
}

/** Van de tekening van NS naar lak met gladde kleurranden, en de tekens die er los op komen. */
export function maakLakbeeld(pixels: Pixels, vorm: Treinvorm, plan: Treinplan, fijn = FIJN): Lakbeeld {
  const glad = plan.binnen.map((langs) => Math.round(langs * PIXELS_PER_METER)) as [number, number];
  const lak = vulRanden(ontroest(pixels), vorm, glad);
  wisRuiten(lak, [...plan.ramen, ...plan.deuren.flatMap((deur) => deur.ruiten)]);
  doofBorden(lak, plan.ramen);
  const { tekens, weg } = vindTekens(lak, onderDeRuit(plan, lak.height), plan.deuren.map((deur) => naarPixels(deur, lak.height)));
  wisDeurlijnen(lak, plan);
  const vlakken = maakKleurvlakken(lak, weg, glad);
  return { tekens, ...inCellen(vlakken, fijn) };
}

function inCellen(vlakken: Kleurvlakken, fijn: Fijnheid): Randbeeld {
  const cellen = maakRandcellen(vlakken, vindRandlijnen(vlakken), fijn);
  return { cellen, verte: maakVerteBeeld(cellen, fijn) };
}

/** Wielen en dakspullen met dezelfde gladde randen; doorzichtig krijgt een eigen kleur, `LEEG`. */
export function maakOnderstelbeeld(pixels: Pixels, vorm: Treinvorm, fijn = FIJN): Randbeeld {
  const { width, height, data } = ontroest(zonderBak(pixels, vorm));
  const vol = new Uint8ClampedArray(data);
  for (let i = 0; i < vol.length; i += 4) if (vol[i + 3]! < 128) vol.set(LEEG, i);
  return inCellen(maakKleurvlakken({ width, height, data: vol }), fijn);
}
