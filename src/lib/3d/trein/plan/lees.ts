import { PIXELS_PER_METER } from '../treinvorm';
import type { Treinsoort } from './soorten';
import type { Deur, Raam } from './typen';

export interface Pixels {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

/** Rechthoek in pixels van de tekening; `x1` en `y1` horen er net niet bij. */
export interface Rechthoek {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** Midden van de dwarsregel onder een klapraampje. */
  regel?: number;
}

/** NS tekent glas in neutraal lichtgrijs; bovendeks iets lichter dan beneden. */
export function isGlaskleur(r: number, g: number, b: number): boolean {
  return r >= 160 && r <= 223 && Math.abs(r - g) < 5 && Math.abs(g - b) < 5;
}

function vulVlek(glas: Uint8Array, width: number, begin: number): Rechthoek & { aantal: number } {
  const rij = [begin];
  glas[begin] = 0;
  const vlek = { x0: width, x1: 0, y0: Infinity, y1: 0, aantal: 0 };
  while (rij.length) {
    const plek = rij.pop()!;
    const [x, y] = [plek % width, Math.floor(plek / width)];
    vlek.x0 = Math.min(vlek.x0, x);
    vlek.x1 = Math.max(vlek.x1, x + 1);
    vlek.y0 = Math.min(vlek.y0, y);
    vlek.y1 = Math.max(vlek.y1, y + 1);
    vlek.aantal++;
    for (const buur of [x > 0 ? plek - 1 : -1, x < width - 1 ? plek + 1 : -1, plek - width, plek + width]) {
      if (!glas[buur]) continue;
      glas[buur] = 0;
      rij.push(buur);
    }
  }
  return vlek;
}

/** Vindt de ruiten in een zijaanzicht. Een klapraampje boven een ruit telt als één raam. */
export function vindRuiten({ width, height, data }: Pixels): Rechthoek[] {
  const glas = new Uint8Array(width * height);
  for (let i = 0; i < glas.length; i++) {
    const p = i * 4;
    glas[i] = data[p + 3]! > 128 && isGlaskleur(data[p]!, data[p + 1]!, data[p + 2]!) ? 1 : 0;
  }
  const vlekken: Rechthoek[] = [];
  for (let i = 0; i < glas.length; i++) {
    if (!glas[i]) continue;
    const { aantal, ...vlek } = vulVlek(glas, width, i);
    const [breed, hoog] = [vlek.x1 - vlek.x0, vlek.y1 - vlek.y0];
    if (breed < 5 || hoog < 3 || aantal < 0.7 * breed * hoog) continue;
    const boven = vlekken.find(({ x0, x1, y1 }) =>
      Math.abs(x0 - vlek.x0) < 3 && Math.abs(x1 - vlek.x1) < 3 && vlek.y0 - y1 >= 0 && vlek.y0 - y1 < 5);
    if (boven) Object.assign(boven, { regel: (boven.y1 + vlek.y0) / 2, y1: vlek.y1 });
    else vlekken.push(vlek);
  }
  return vlekken.filter(({ y0, y1 }) => y1 - y0 >= 8).sort((a, b) => a.x0 - b.x0);
}

/** Twee even grote, smalle ruiten vlak naast elkaar zijn samen een dubbele deur. */
function vindDeuren(ruiten: readonly Rechthoek[], enkel: boolean): { x0: number; x1: number; ruiten: Rechthoek[] }[] {
  if (enkel) {
    // Eén breed blad met een staande ruit; alle andere ramen zijn liggend.
    return ruiten
      .filter(({ x0, x1, y0, y1 }) => x1 - x0 <= 15 && x1 - x0 >= 10 && y1 - y0 >= 18)
      .map((ruit) => ({ x0: (ruit.x0 + ruit.x1) / 2 - 16.5, x1: (ruit.x0 + ruit.x1) / 2 + 16.5, ruiten: [ruit] }));
  }
  const deuren = [];
  for (let i = 1; i < ruiten.length; i++) {
    const [a, b] = [ruiten[i - 1]!, ruiten[i]!];
    const [tussen, breed] = [b.x0 - a.x1, a.x1 - a.x0];
    if (tussen < 6 || tussen > 14 || breed > 16 || Math.abs(breed - (b.x1 - b.x0)) > 1) continue;
    if (Math.abs(a.y0 - b.y0) > 1 || a.y1 - a.y0 < 16) continue;
    deuren.push({ x0: a.x0 - tussen / 2, x1: b.x1 + tussen / 2, ruiten: [a, b] });
    i++;
  }
  return deuren;
}

export interface Zijkant {
  ramen: Raam[];
  deuren: Deur[];
}

/** Zet de ruiten om naar ramen en deuren in meters; de ruiten van de cabine en op het dak vallen af. */
export function leesZijkant(ruiten: readonly Rechthoek[], breedte: number, hoogte: number, soort: Treinsoort): Zijkant {
  const m = (px: number) => px / PIXELS_PER_METER;
  const lengte = m(breedte);
  const hoogst = soort.vloer + (soort.dubbeldek ? 3.2 : 2.3);
  const vanReizigers = ruiten.filter(({ x0, x1, y0 }) =>
    m(x0) > soort.cabine - 0.1 && m(x1) < lengte - soort.cabine + 0.1 && m(hoogte - y0) < hoogst);
  const deuren = vindDeuren(vanReizigers, soort.enkel);
  const naarVlak = ({ x0, x1, y0, y1, regel }: Rechthoek): Raam => ({
    van: m(x0), tot: m(x1), onder: m(hoogte - y1), boven: m(hoogte - y0), ...(regel !== undefined && { regel: m(hoogte - regel) }),
  });
  const inDeur = new Set(deuren.flatMap((deur) => deur.ruiten));
  return {
    ramen: vanReizigers.filter((ruit) => !inDeur.has(ruit)).map(naarVlak),
    deuren: deuren.map(({ x0, x1, ruiten: inBlad }) => ({
      van: m(x0), tot: m(x1), onder: soort.vloer, boven: soort.deurtop, bladen: soort.enkel ? 1 : 2,
      ruiten: inBlad.map(naarVlak),
    })),
  };
}
