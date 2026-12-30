import * as THREE from 'three';
import { laatTekeningLos } from '../../licht/zuinig';
import type { Werk } from '../werk';

/** Stukje van een vel met plaatjes: links, onder, breedte en hoogte van 0 tot 1. */
export type Beeld = readonly [u: number, v: number, breed: number, hoog: number];
export type Tekening = (stift: CanvasRenderingContext2D, breed: number, hoog: number) => void;

const RAND = 2;
export const LETTER = '"Atkinson Hyperlegible Next Variable", "Atkinson Hyperlegible Next", system-ui, sans-serif';

interface Vak {
  op: readonly [x: number, y: number, breed: number, hoog: number];
  teken: Tekening;
}

function maakCanvas(breed: number, hoog: number) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [breed, hoog];
  const stift = canvas.getContext('2d')!;
  stift.fillStyle = '#808080';
  stift.fillRect(0, 0, breed, hoog);
  return { canvas, stift };
}

/**
 * Eén afbeelding met alle bordjes en vlakken van een winkel: dan hoeft er maar één keer getekend te worden.
 * Met `direct` staat alles er meteen op. Anders onthoudt het vel alleen wat erop hoort, tot je het met `teken` op maat maakt.
 */
export class Vel {
  readonly kaart: THREE.CanvasTexture;
  /** Wit, voor alles wat alleen een kleur heeft. */
  readonly effen: Beeld;
  private readonly stift: CanvasRenderingContext2D | null;
  private readonly vakken: Vak[] = [];
  private readonly beelden = new Map<string, Beeld>();
  private readonly maat: readonly [number, number];
  private x = 0;
  private y = 0;
  private rijhoogte = 0;

  /** `hout` is de kleur van al het hout op dit vel. */
  constructor(breed: number, hoog: number, direct = true, readonly hout = '#d5b387') {
    this.maat = [breed, hoog];
    const { canvas, stift } = maakCanvas(...(direct ? this.maat : [1, 1] as const));
    this.stift = direct ? stift : null;
    this.kaart = new THREE.CanvasTexture(canvas);
    this.kaart.colorSpace = THREE.SRGBColorSpace;
    this.kaart.anisotropy = 8;
    const [u, v, b, h] = this.beeld('effen', 24, 24, (pen) => {
      pen.fillStyle = '#ffffff';
      pen.fillRect(0, 0, 24, 24);
    });
    this.effen = [u + b / 2, v + h / 2, 0, 0];
  }

  /** Zet iets de eerste keer op het vel en geeft daarna dezelfde plek terug. Teken steeds precies hetzelfde. */
  beeld(naam: string, breed: number, hoog: number, teken: Tekening): Beeld {
    const bestaand = this.beelden.get(naam);
    if (bestaand) return bestaand;
    const [b, h] = this.maat;
    if (this.x + breed > b) [this.x, this.y, this.rijhoogte] = [0, this.y + this.rijhoogte, 0];
    if (this.y + hoog > h) throw new Error(`Het vel is vol bij ${naam}`);
    const vak: Vak = { op: [this.x, this.y, breed, hoog], teken };
    if (this.stift) {
      zet(this.stift, vak);
      this.kaart.needsUpdate = true;
    } else this.vakken.push(vak);
    const plek: Beeld = [(this.x + RAND) / b, 1 - (this.y + hoog - RAND) / h, (breed - RAND * 2) / b, (hoog - RAND * 2) / h];
    this.beelden.set(naam, plek);
    this.x += breed;
    this.rijhoogte = Math.max(this.rijhoogte, hoog);
    return plek;
  }

  /** Tekent alles op deze schaal, niet hoger dan nodig. Tot het klaar is blijft het oude beeld staan. */
  *teken(schaal: number): Werk<void> {
    const [breed, vol] = this.maat;
    const { canvas, stift } = maakCanvas(breed * schaal, Math.ceil((this.y + this.rijhoogte) * schaal));
    stift.scale(schaal, schaal);
    for (const vak of this.vakken) {
      zet(stift, vak);
      yield;
    }
    const { kaart } = this;
    // De maat is anders, dus de grafische kaart moet er een nieuwe plek voor maken.
    kaart.dispose();
    kaart.image = canvas;
    kaart.repeat.y = (vol * schaal) / canvas.height;
    kaart.offset.y = 1 - kaart.repeat.y;
    kaart.needsUpdate = true;
    laatTekeningLos(kaart);
  }
}

function zet(stift: CanvasRenderingContext2D, { op: [x, y, breed, hoog], teken }: Vak) {
  stift.save();
  stift.beginPath();
  stift.rect(x, y, breed, hoog);
  stift.clip();
  stift.translate(x, y);
  teken(stift, breed, hoog);
  stift.restore();
}

/** Zet tekst zo groot mogelijk in een vak, over meer regels als dat beter past. */
export function schrijf(
  stift: CanvasRenderingContext2D, tekst: string, [x, y, breed, hoog]: readonly [number, number, number, number],
  { kleur = '#ffffff', dikte = 700, regels = 1, kant = 'center' as CanvasTextAlign } = {},
) {
  const woorden = tekst.split(' ');
  const lijst: string[] = [''];
  const perRegel = tekst.length / regels;
  for (const woord of woorden) {
    const laatste = lijst.length - 1;
    const samen = `${lijst[laatste]} ${woord}`.trim();
    if (samen.length > perRegel + 2 && lijst[laatste] && lijst.length < regels) lijst.push(woord);
    else lijst[laatste] = samen;
  }
  let maat = (hoog / lijst.length) * 0.92;
  stift.font = `${dikte} ${maat}px ${LETTER}`;
  const langste = Math.max(...lijst.map((regel) => stift.measureText(regel).width));
  maat *= Math.min(1, breed / langste);
  stift.font = `${dikte} ${maat}px ${LETTER}`;
  stift.fillStyle = kleur;
  stift.textAlign = kant;
  stift.textBaseline = 'middle';
  const tx = kant === 'center' ? x + breed / 2 : kant === 'left' ? x : x + breed;
  const regelhoogte = Math.min(hoog / lijst.length, maat * 1.12);
  lijst.forEach((regel, i) => stift.fillText(regel, tx, y + hoog / 2 + (i - (lijst.length - 1) / 2) * regelhoogte + maat * 0.04));
}
