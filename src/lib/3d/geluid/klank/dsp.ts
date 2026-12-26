/** Bouwstenen om klanken uit te rekenen. Alles is zelfgemaakt: geen opnames, en geen geluid van NS. */
export type Golf = Float32Array<ArrayBuffer>;
export type Toeval = () => number;

/** Vaste reeks toeval, zodat een klank elke keer gelijk is en te testen valt. */
export function maakToeval(zaad: number): Toeval {
  let a = zaad >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function maakGolf(sec: number, rate: number, waarde: (t: number, i: number) => number): Golf {
  const golf = new Float32Array(Math.max(1, Math.round(sec * rate)));
  for (let i = 0; i < golf.length; i++) golf[i] = waarde(i / rate, i);
  return golf;
}

export type Filter = (x: number) => number;

function tweedeOrde(b0: number, b1: number, b2: number, a1: number, a2: number): Filter {
  let [z1, z2] = [0, 0];
  return (x) => {
    const y = b0 * x + z1;
    z1 = b1 * x - a1 * y + z2;
    z2 = b2 * x - a2 * y;
    return y;
  };
}

function hoekwaarden(hz: number, q: number, rate: number) {
  const w = (2 * Math.PI * Math.min(hz, rate * 0.48)) / rate;
  return { cos: Math.cos(w), alfa: Math.sin(w) / (2 * q) };
}

export function laagdoor(hz: number, rate: number, q = 0.707): Filter {
  const { cos, alfa } = hoekwaarden(hz, q, rate);
  const a0 = 1 + alfa;
  return tweedeOrde((1 - cos) / 2 / a0, (1 - cos) / a0, (1 - cos) / 2 / a0, (-2 * cos) / a0, (1 - alfa) / a0);
}

export function hoogdoor(hz: number, rate: number, q = 0.707): Filter {
  const { cos, alfa } = hoekwaarden(hz, q, rate);
  const a0 = 1 + alfa;
  return tweedeOrde((1 + cos) / 2 / a0, -(1 + cos) / a0, (1 + cos) / 2 / a0, (-2 * cos) / a0, (1 - alfa) / a0);
}

/** Laat één toonhoogte door; hoge q is smal. Op de top is de versterking 1. */
export function band(hz: number, rate: number, q: number): Filter {
  const { cos, alfa } = hoekwaarden(hz, q, rate);
  const a0 = 1 + alfa;
  return tweedeOrde(alfa / a0, 0, -alfa / a0, (-2 * cos) / a0, (1 - alfa) / a0);
}

/** Ruis die per octaaf zachter wordt, zoals de meeste geluiden buiten. */
export function rozeRuis(toeval: Toeval): () => number {
  let [a, b, c] = [0, 0, 0];
  return () => {
    const wit = toeval() * 2 - 1;
    a = 0.99765 * a + wit * 0.099046;
    b = 0.963 * b + wit * 0.2965164;
    c = 0.57 * c + wit * 1.0526913;
    return (a + b + c + wit * 0.1848) * 0.2;
  };
}

export const witteRuis = (toeval: Toeval) => () => toeval() * 2 - 1;

/** Laat het einde overgaan in het begin, zodat een lus niet tikt. Wordt `naad` seconden korter. */
export function maakLus(golf: Golf, rate: number, naad = 0.25): Golf {
  const over = Math.min(Math.round(naad * rate), Math.floor(golf.length / 2));
  const lus = golf.slice(0, golf.length - over);
  for (let i = 0; i < over; i++) {
    const deel = (i / over) * (Math.PI / 2);
    lus[i] = golf[i]! * Math.sin(deel) + golf[lus.length + i]! * Math.cos(deel);
  }
  return lus;
}

export function rms(golf: ArrayLike<number>): number {
  let som = 0;
  for (let i = 0; i < golf.length; i++) som += golf[i]! ** 2;
  return Math.sqrt(som / Math.max(1, golf.length));
}

export function piek(golf: ArrayLike<number>): number {
  let hoogste = 0;
  for (let i = 0; i < golf.length; i++) hoogste = Math.max(hoogste, Math.abs(golf[i]!));
  return hoogste;
}

function schaal(golf: Golf, factor: number): Golf {
  for (let i = 0; i < golf.length; i++) golf[i]! *= factor;
  return golf;
}

/** Onder deze toon hoor je op een telefoon niets; het kost alleen ruimte voor wat je wel hoort. */
const LAAGST_HZ = 70;

/** Haalt gedreun weg dat geen luidspreker laat horen. Draait de lus twee keer rond, zodat de naad heel blijft. */
export function zonderGedreun(golf: Golf, rate: number, hz = LAAGST_HZ): Golf {
  const [een, twee] = [hoogdoor(hz, rate), hoogdoor(hz, rate)];
  for (let i = 0; i < golf.length; i++) twee(een(golf[i]!));
  return golf.map((x) => twee(een(x)));
}

/** Drukt uitschieters plat, zodat niemand boven de rest uit schreeuwt. */
export function drukPlat(golf: Golf, keerGemiddeld = 3): Golf {
  const grens = rms(golf) * keerGemiddeld || 1;
  return golf.map((x) => grens * Math.tanh(x / grens));
}

/** Zelfde gemiddelde sterkte voor elke lus; pieken blijven onder 1. */
export function opSterkte(golf: Golf, doel = 0.12): Golf {
  return schaal(golf, Math.min(doel / (rms(golf) || 1), 0.95 / (piek(golf) || 1)));
}

/** Zelfde hoogste uitslag voor korte klanken, met een zacht begin en eind. */
export function opPiek(golf: Golf, rate: number, doel = 0.5): Golf {
  const rand = Math.min(Math.round(0.002 * rate), golf.length >> 1);
  for (let i = 0; i < rand; i++) {
    golf[i]! *= i / rand;
    golf[golf.length - 1 - i]! *= i / rand;
  }
  return schaal(golf, doel / (piek(golf) || 1));
}

/** Vloeiend tussen 0 en 1. */
export function zacht(van: number, tot: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - van) / (tot - van)));
  return t * t * (3 - 2 * t);
}

export const sinus = (hz: number, t: number, fase = 0) => Math.sin(2 * Math.PI * hz * t + fase);
