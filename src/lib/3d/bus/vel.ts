import type { Uitsnede } from '../station/basis/bordenvel';

/** Klein vel met een vaste maat, voor schermen die steeds opnieuw getekend worden. Beelden komen in rijen van bijna dezelfde hoogte. */
export class Vel {
  private readonly rijen: { x: number; y: number; h: number }[] = [];
  readonly breed: number;
  readonly hoog: number;

  constructor(breed: number, hoog: number) {
    [this.breed, this.hoog] = [breed, hoog];
  }

  leg(b: number, h: number): Uitsnede {
    let rij = this.rijen.find((r) => r.h >= h && r.h <= h * 1.35 && r.x + b <= this.breed);
    if (!rij) {
      const vorige = this.rijen.at(-1);
      rij = { x: 0, y: vorige ? vorige.y + vorige.h + 4 : 0, h };
      if (rij.y + h > this.hoog) throw new Error('Het bordenvel is vol');
      this.rijen.push(rij);
    }
    const plek = { x: rij.x, y: rij.y, b, h };
    rij.x += b + 4;
    return plek;
  }
}
