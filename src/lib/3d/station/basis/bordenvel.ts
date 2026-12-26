import * as THREE from 'three';
import type { Werk } from '../../navigatie/werk';
import { maakGelaagd, type Gelaagd } from '../zicht/gelaagd';
import type { Laag } from './bouwplaats';
import { Oppervlak } from './oppervlak';
import { tekenvel, type Stift } from './tekenvel';

export interface Uitsnede {
  x: number;
  y: number;
  b: number;
  h: number;
}

/** Legt rechthoeken op één vel, in rijen van ongeveer dezelfde hoogte. */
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

interface Stand {
  x: number;
  /** Midden van het bord. */
  y: number;
  z: number;
  /** Kant waar het bord naartoe kijkt, in graden; 0 is tegen `langs` in. */
  graden: number;
}

/** Legt een beeld van een vel op een vlak in de ruimte. */
export function plak(vlak: Oppervlak, vel: Vel, { x, y, b, h }: Uitsnede, [breed, hoog]: [number, number], stand: Stand) {
  const hoek = THREE.MathUtils.degToRad(stand.graden);
  const [opX, opZ] = [(-Math.cos(hoek) * breed) / 2, (-Math.sin(hoek) * breed) / 2];
  const [u0, u1, v0, v1] = [(x + 1) / vel.breed, (x + b - 1) / vel.breed, 1 - (y + h - 1) / vel.hoog, 1 - (y + 1) / vel.hoog];
  const [onder, boven] = [stand.y - hoog / 2, stand.y + hoog / 2];
  vlak.vierhoek(
    [
      [stand.x - opX, onder, stand.z - opZ],
      [stand.x + opX, onder, stand.z + opZ],
      [stand.x + opX, boven, stand.z + opZ],
      [stand.x - opX, boven, stand.z - opZ],
    ],
    [
      [u0, v0],
      [u1, v0],
      [u1, v1],
      [u0, v1],
    ],
  );
}

export function schermmateriaal(map: THREE.Texture, gloed: number, ruw = 0.35): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#ffffff',
    emissiveIntensity: gloed,
    roughness: ruw,
    color: '#6f6f6f',
    userData: { gloed },
  });
}

interface Tekening {
  plek: Uitsnede;
  teken: (stift: Stift) => void;
}

function zetOpVel(stift: Stift, { plek, teken }: Tekening) {
  stift.save();
  stift.beginPath();
  stift.rect(plek.x, plek.y, plek.b, plek.h);
  stift.clip();
  stift.translate(plek.x, plek.y);
  teken(stift);
  stift.restore();
}

/** Alle vaste borden en posters van een station op één vel, in één tekenopdracht. */
export class Bordenvel {
  private readonly vel = new Vel(2048, 3072);
  private readonly tekeningen: Tekening[] = [];
  private readonly bekend = new Map<string, Uitsnede>();
  private readonly lagen: Record<Laag, Oppervlak> = { boven: new Oppervlak(), onder: new Oppervlak() };

  /** Een beeld met dezelfde sleutel staat maar één keer op het vel. */
  beeld(sleutel: string, b: number, h: number, teken: (stift: Stift) => void): Uitsnede {
    let plek = this.bekend.get(sleutel);
    if (!plek) {
      plek = this.vel.leg(b, h);
      this.bekend.set(sleutel, plek);
      this.tekeningen.push({ plek, teken });
    }
    return plek;
  }

  hang(laag: Laag, plek: Uitsnede, maat: [number, number], stand: Stand) {
    plak(this.lagen[laag], this.vel, plek, maat, stand);
  }

  private* maakMateriaal(): Werk<THREE.MeshStandardMaterial> {
    let stift: Stift | null = null;
    const canvas = tekenvel(this.vel.breed, this.vel.hoog, (pen) => (stift = pen));
    if (stift) {
      for (const tekening of this.tekeningen) {
        zetOpVel(stift, tekening);
        yield;
      }
    }
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    // Mat, zoals een echt bord: met glans wordt de naam op de gevel in laag zonlicht wit.
    return schermmateriaal(map, 0.6, 1);
  }

  * bouw(diepGrens: number): Werk<Gelaagd[]> {
    const [boven, onder] = [this.lagen.boven, this.lagen.onder].map((vlak) => (vlak.leeg ? [] : [vlak.bouw()]));
    if (boven!.length + onder!.length === 0) return [];
    return [yield* maakGelaagd({ boven: boven!, onder: onder! }, yield* this.maakMateriaal(), diepGrens)];
  }
}
