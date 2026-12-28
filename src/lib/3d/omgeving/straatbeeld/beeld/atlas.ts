import * as THREE from 'three';
import { laatTekeningLos } from '@/lib/3d/licht/zuinig';
import { BORDLETTER } from '../../../borden/tekenSpoorbord';
import type { Werk } from '../../../navigatie/werk';
import type { Plaat } from '../hangplek';
import { tekeningVan } from './borden';
import { tekenBord } from './tekenBord';

type Vak = readonly [x: number, y: number, breed: number, hoog: number];

const BREED_PX = 1024;
const BORD_PX = 96;
export const TEKST_PX = [128, 48] as const;
/** Lucht om elk vak, anders lopen buren van verre door elkaar. */
const LUCHT_PX = 2;
const GRIJS_PX = 16;

export interface Indeling {
  hoog: number;
  /** Per bord en per tekst waar hij staat, in pixels. */
  borden: ReadonlyMap<string, Vak>;
  teksten: ReadonlyMap<string, Vak>;
  /** Egaal grijs, voor palen en de achterkant van borden. */
  grijs: Vak;
}

/** Geeft elk verschillend bord en elke verschillende tekst een eigen vak in het plaatje. */
export function deelIn(platen: readonly Pick<Plaat, 'soort' | 'naam'>[]): Indeling {
  const namen = (welke: Plaat['soort']) => [...new Set(platen.filter(({ soort }) => soort === welke).map(({ naam }) => naam))];
  const rij = (lijst: readonly string[], breed: number, hoog: number, begin: number) => {
    const naast = Math.floor(BREED_PX / breed);
    const vakken = new Map<string, Vak>(
      lijst.map((naam, i) => [naam, [(i % naast) * breed, begin + Math.floor(i / naast) * hoog, breed, hoog]]),
    );
    return { vakken, eind: begin + Math.ceil(lijst.length / naast) * hoog };
  };
  const boven = rij(namen('bord'), BORD_PX, BORD_PX, GRIJS_PX);
  const onder = rij(namen('onderbord'), ...TEKST_PX, boven.eind);
  return { hoog: Math.ceil(onder.eind / 4) * 4, borden: boven.vakken, teksten: onder.vakken, grijs: [0, 0, BREED_PX, GRIJS_PX] };
}

/** Van een punt in een vak van 100 bij 100 naar de plek in het plaatje; v loopt van onder naar boven. */
export const naarUv = ([x, y, breed, hoog]: Vak, totaal: number, px: number, py: number): readonly [u: number, v: number] => [
  (x + LUCHT_PX + (px / 100) * (breed - 2 * LUCHT_PX)) / BREED_PX, 1 - (y + LUCHT_PX + (py / 100) * (hoog - 2 * LUCHT_PX)) / totaal,
];

/** Breekt een tekst af op woorden, met hooguit `letters` per regel als dat kan. */
export function breekAf(tekst: string, letters: number): string[] {
  const regels: string[] = [];
  for (const woord of tekst.split(' ')) {
    const vorige = regels.at(-1);
    if (vorige !== undefined && vorige.length + 1 + woord.length <= letters) regels[regels.length - 1] = `${vorige} ${woord}`;
    else regels.push(woord);
  }
  return regels;
}

function tekenTekst(stift: CanvasRenderingContext2D, tekst: string, [x, y, breed, hoog]: Vak) {
  stift.fillStyle = '#22282c';
  stift.fillRect(x + 1, y + 1, breed - 2, hoog - 2);
  stift.fillStyle = '#f6faf5';
  stift.fillRect(x + 3, y + 3, breed - 6, hoog - 6);
  // Een getal en zijn eenheid blijven bij elkaar.
  const regels = breekAf(tekst.replace(/(\d) (?=[hu]\b)/g, '$1\u00a0'), tekst.length > 40 ? 22 : 16);
  const maat = Math.min(17, (hoog - 8) / regels.length);
  stift.fillStyle = '#22282c';
  stift.font = `600 ${maat}px ${BORDLETTER}`;
  stift.textAlign = 'center';
  stift.textBaseline = 'middle';
  regels.forEach((regel, i) => stift.fillText(regel, x + breed / 2, y + hoog / 2 + (i - (regels.length - 1) / 2) * maat, breed - 10));
}

/** Tekent alles, een paar vakken per keer. */
export function* tekenAtlas({ hoog, borden, teksten }: Indeling): Werk<THREE.CanvasTexture> {
  const doek = Object.assign(document.createElement('canvas'), { width: BREED_PX, height: hoog });
  const stift = doek.getContext('2d');
  if (stift) {
    // Grijs onder alles: dan heeft een bord van ver geen zwarte rand.
    stift.fillStyle = '#9a9fa1';
    stift.fillRect(0, 0, BREED_PX, hoog);
    for (const [beeld, [x, y, breed]] of borden) {
      tekenBord(stift, tekeningVan(beeld)!, x + LUCHT_PX, y + LUCHT_PX, breed - 2 * LUCHT_PX);
      yield;
    }
    for (const [tekst, vak] of teksten) tekenTekst(stift, tekst, vak);
    yield;
  }
  const beeld = new THREE.CanvasTexture(doek);
  beeld.colorSpace = THREE.SRGBColorSpace;
  beeld.anisotropy = 8;
  laatTekeningLos(beeld);
  return beeld;
}
