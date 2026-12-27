import type { Pixels } from '../plan/lees';
import { wisLijntjes } from './bijwerken';

export type Rgb = readonly [number, number, number];

/** Een tekening als vlakken van één kleur: per punt het nummer van de kleur. */
export interface Kleurvlakken {
  width: number;
  height: number;
  nummers: Uint16Array;
  kleuren: Rgb[];
}

/** Kleuren die dichter bij elkaar liggen tellen als één; zo verdwijnt ook de vage rand van de tekening. */
const ZELFDE = 28;
/** Meer past er niet in het nummer dat een vakje bewaart, zie `Randcellen`. Echte treinen hebben er enkele tientallen. */
const HOOGUIT = 256;
/** Een kleur telt mee vanaf dit deel van de tekening. */
const MINSTENS = 1 / 2500;
/** Kleinere vlekjes gaan op in hun omgeving. */
const VLEKJE = 12;
/** Langs de reizigers ook grotere vlekken: plaatjes en luikjes die op deze schaal niet te tekenen zijn. */
const GROTE_VLEK = { breed: 16, hoog: 14, punten: 90 };
const GEEN = 0xffff;

const verschil = (a: Rgb, r: number, g: number, b: number) => Math.hypot(a[0] - r, a[1] - g, a[2] - b);

/** De kleuren die echt een vlak vormen, de grootste eerst. */
export function hoofdkleuren({ width, height, data }: Pixels): Rgb[] {
  const telling = new Map<number, number>();
  for (let i = 0; i < width * height * 4; i += 4) {
    const kleur = (data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!;
    telling.set(kleur, (telling.get(kleur) ?? 0) + 1);
  }
  const uit: Rgb[] = [];
  for (const [kleur, aantal] of [...telling].sort((a, b) => b[1] - a[1])) {
    if (aantal < Math.max(4, width * height * MINSTENS) || uit.length === HOOGUIT) break;
    const rgb: Rgb = [kleur >> 16, (kleur >> 8) & 255, kleur & 255];
    if (uit.every((een) => verschil(een, ...rgb) >= ZELFDE)) uit.push(rgb);
  }
  return uit;
}

/** Buren links, rechts, boven en onder, binnen de tekening. */
function buren(plek: number, width: number, aantal: number): number[] {
  const x = plek % width;
  return [x > 0 ? plek - 1 : -1, x < width - 1 ? plek + 1 : -1, plek - width, plek + width].filter((buur) => buur >= 0 && buur < aantal);
}

/** Punten zonder kleur krijgen, laag voor laag, de kleur van de buur die er het meest op lijkt. */
function vulAan(nummers: Uint16Array, { width, data }: Pixels, kleuren: Rgb[]) {
  let open: number[] = [];
  nummers.forEach((nummer, plek) => nummer === GEEN && open.push(plek));
  while (open.length) {
    const gevonden: [number, number][] = [];
    const over: number[] = [];
    for (const plek of open) {
      const keuzes = buren(plek, width, nummers.length).map((buur) => nummers[buur]!).filter((nummer) => nummer !== GEEN);
      if (!keuzes.length) {
        over.push(plek);
        continue;
      }
      const [r, g, b] = [data[plek * 4]!, data[plek * 4 + 1]!, data[plek * 4 + 2]!];
      gevonden.push([plek, keuzes.reduce((a, c) => (verschil(kleuren[c]!, r, g, b) < verschil(kleuren[a]!, r, g, b) ? c : a))]);
    }
    if (!gevonden.length) return;
    for (const [plek, nummer] of gevonden) nummers[plek] = nummer;
    open = over;
  }
}

/** Banen lopen langs de trein, dus onder een weggehaald teken loopt de kleur van links of rechts door. */
function vulPerRij(nummers: Uint16Array, width: number, weg: ReadonlySet<number>) {
  const bron = nummers.slice();
  for (const plek of weg) {
    const x = plek % width;
    for (let k = 1; k < width && nummers[plek] === GEEN; k++) {
      const [links, rechts] = [x - k >= 0 ? bron[plek - k]! : GEEN, x + k < width ? bron[plek + k]! : GEEN];
      nummers[plek] = links !== GEEN ? links : rechts;
    }
  }
}

/** Losse vlekjes, kleiner dan een hand, leegmaken zodat hun omgeving eroverheen groeit. */
function wisVlekjes(nummers: Uint16Array, width: number, [van, tot]: readonly [number, number]): Set<number> {
  const gezien = new Uint8Array(nummers.length);
  const gewist = new Set<number>();
  for (let begin = 0; begin < nummers.length; begin++) {
    if (gezien[begin]) continue;
    const vlek = [begin];
    gezien[begin] = 1;
    for (let i = 0; i < vlek.length; i++) {
      for (const buur of buren(vlek[i]!, width, nummers.length)) {
        if (gezien[buur] || nummers[buur] !== nummers[begin]) continue;
        gezien[buur] = 1;
        vlek.push(buur);
      }
    }
    if (vlek.length >= GROTE_VLEK.punten) continue;
    const kolommen = vlek.map((plek) => plek % width);
    const [links, rechts] = [Math.min(...kolommen), Math.max(...kolommen)];
    const hoog = Math.floor((Math.max(...vlek) - begin) / width);
    const groot = links > van && rechts < tot && hoog < GROTE_VLEK.hoog && rechts - links < GROTE_VLEK.breed;
    if (vlek.length < VLEKJE || groot) for (const plek of vlek) gewist.add(plek);
  }
  for (const plek of gewist) nummers[plek] = GEEN;
  return gewist;
}

/**
 * Verdeelt een tekening in vlakken van één kleur. Wat in `weg` staat, zoals een logo, vult de omgeving op; tussen de kolommen `glad`
 * verdwijnen ook grotere vlekken.
 */
export function maakKleurvlakken(
  tekening: Pixels, weg: ReadonlySet<number> = new Set(), glad: readonly [number, number] = [0, 0],
): Kleurvlakken {
  const { width, height, data } = tekening;
  const kleuren = hoofdkleuren(tekening);
  const nummers = new Uint16Array(width * height).fill(GEEN);
  // Een tekening heeft maar enkele tientallen kleuren; elke kleur zoeken we één keer op.
  const bekend = new Map<number, number>();
  const zoek = (r: number, g: number, b: number) => {
    const af = kleuren.map((kleur) => verschil(kleur, r, g, b));
    const dichtst = af.indexOf(Math.min(...af));
    return af[dichtst]! < ZELFDE ? dichtst : GEEN;
  };
  for (let plek = 0; plek < nummers.length; plek++) {
    if (weg.has(plek)) continue;
    const [r, g, b] = [data[plek * 4]!, data[plek * 4 + 1]!, data[plek * 4 + 2]!];
    const kleur = (r << 16) | (g << 8) | b;
    if (!bekend.has(kleur)) bekend.set(kleur, zoek(r, g, b));
    nummers[plek] = bekend.get(kleur)!;
  }
  vulPerRij(nummers, width, weg);
  vulAan(nummers, tekening, kleuren);
  if (glad[1] > glad[0]) wisLijntjes(nummers, width, kleuren);
  vulPerRij(nummers, width, wisVlekjes(nummers, width, glad));
  return { width, height, nummers, kleuren };
}
