import * as THREE from 'three';
import { laatTekeningLos } from '../../licht/zuinig';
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

  /** Is er nog plaats voor een beeld van deze maat? */
  past(b: number, h: number): boolean {
    const vorige = this.rijen.at(-1);
    return this.rijen.some((r) => r.h >= h && r.h <= h * 1.35 && r.x + b <= this.breed)
      || (vorige ? vorige.y + vorige.h + 4 : 0) + h <= this.hoog;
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

const LEEG = (): Record<Laag, Oppervlak> => ({ boven: new Oppervlak(), onder: new Oppervlak() });

/** Eén vel met de tekeningen erop en de vlakken in het station die ernaar kijken. */
interface Blad {
  vel: Vel;
  tekeningen: Tekening[];
  lagen: Record<Laag, Oppervlak>;
}

export interface Beeld extends Uitsnede {
  blad: Blad;
}

function* maakMateriaal({ vel, tekeningen }: Blad): Werk<THREE.MeshStandardMaterial> {
  let stift: Stift | null = null;
  const canvas = tekenvel(vel.breed, vel.hoog, (pen) => (stift = pen));
  if (stift) {
    for (const tekening of tekeningen) {
      zetOpVel(stift, tekening);
      yield;
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  laatTekeningLos(map);
  // Mat, zoals een echt bord: met glans wordt de naam op de gevel in laag zonlicht wit.
  return schermmateriaal(map, 0.6, 1);
}

/** Alle vaste borden en posters van een station op één vel, in één tekenopdracht. Een groot station krijgt een tweede vel. */
export class Bordenvel {
  private readonly bladen: Blad[] = [];
  private readonly bekend = new Map<string, Beeld>();

  /** Een beeld met dezelfde sleutel staat maar één keer op het vel. */
  beeld(sleutel: string, b: number, h: number, teken: (stift: Stift) => void): Beeld {
    let plek = this.bekend.get(sleutel);
    if (!plek) {
      let blad = this.bladen.find(({ vel }) => vel.past(b, h));
      if (!blad) this.bladen.push((blad = { vel: new Vel(2048, this.bladen.length === 0 ? 3072 : 2048), tekeningen: [], lagen: LEEG() }));
      plek = { ...blad.vel.leg(b, h), blad };
      this.bekend.set(sleutel, plek);
      blad.tekeningen.push({ plek, teken });
    }
    return plek;
  }

  hang(laag: Laag, plek: Beeld, maat: [number, number], stand: Stand) {
    plak(plek.blad.lagen[laag], plek.blad.vel, plek, maat, stand);
  }

  * bouw(diepGrens: number): Werk<Gelaagd[]> {
    const uit: Gelaagd[] = [];
    for (const blad of this.bladen) {
      const [boven, onder] = [blad.lagen.boven, blad.lagen.onder].map((vlak) => (vlak.leeg ? [] : [vlak.bouw()]));
      if (boven!.length + onder!.length === 0) continue;
      uit.push(yield* maakGelaagd({ boven: boven!, onder: onder! }, yield* maakMateriaal(blad), diepGrens));
    }
    return uit;
  }
}
