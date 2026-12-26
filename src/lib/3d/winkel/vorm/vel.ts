import * as THREE from 'three';

/** Stukje van een vel met plaatjes: links, onder, breedte en hoogte van 0 tot 1. */
export type Beeld = readonly [u: number, v: number, breed: number, hoog: number];
export type Tekening = (stift: CanvasRenderingContext2D, breed: number, hoog: number) => void;

const RAND = 2;
export const LETTER = '"Atkinson Hyperlegible Next Variable", "Atkinson Hyperlegible Next", system-ui, sans-serif';

/** Eén afbeelding met alle bordjes en vlakken van een winkel: dan hoeft er maar één keer getekend te worden. */
export class Vel {
  readonly kaart: THREE.CanvasTexture;
  /** Wit, voor alles wat alleen een kleur heeft. */
  readonly effen: Beeld;
  private readonly stift: CanvasRenderingContext2D;
  private readonly beelden = new Map<string, Beeld>();
  private readonly maat: readonly [number, number];
  private x = 0;
  private y = 0;
  private rijhoogte = 0;

  constructor(breed: number, hoog: number) {
    this.maat = [breed, hoog];
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = this.maat;
    this.stift = canvas.getContext('2d')!;
    this.stift.fillStyle = '#808080';
    this.stift.fillRect(0, 0, breed, hoog);
    this.kaart = new THREE.CanvasTexture(canvas);
    this.kaart.colorSpace = THREE.SRGBColorSpace;
    this.kaart.anisotropy = 8;
    const [u, v, b, h] = this.beeld('effen', 24, 24, (stift) => {
      stift.fillStyle = '#ffffff';
      stift.fillRect(0, 0, 24, 24);
    });
    this.effen = [u + b / 2, v + h / 2, 0, 0];
  }

  /** Tekent iets de eerste keer en geeft daarna dezelfde plek terug. */
  beeld(naam: string, breed: number, hoog: number, teken: Tekening): Beeld {
    const bestaand = this.beelden.get(naam);
    if (bestaand) return bestaand;
    const [b, h] = this.maat;
    if (this.x + breed > b) [this.x, this.y, this.rijhoogte] = [0, this.y + this.rijhoogte, 0];
    if (this.y + hoog > h) throw new Error(`Het vel is vol bij ${naam}`);
    this.stift.save();
    this.stift.beginPath();
    this.stift.rect(this.x, this.y, breed, hoog);
    this.stift.clip();
    this.stift.translate(this.x, this.y);
    teken(this.stift, breed, hoog);
    this.stift.restore();
    const plek: Beeld = [(this.x + RAND) / b, 1 - (this.y + hoog - RAND) / h, (breed - RAND * 2) / b, (hoog - RAND * 2) / h];
    this.beelden.set(naam, plek);
    this.x += breed;
    this.rijhoogte = Math.max(this.rijhoogte, hoog);
    this.kaart.needsUpdate = true;
    return plek;
  }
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
