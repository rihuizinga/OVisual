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

interface Maat {
  breed: number;
  hoog: number;
}

type Plek = Uitsnede & { vel: number };

const [VEL_PX, TUSSEN_PX] = [2048, 4];

/**
 * Verdeelt beelden over zo weinig mogelijk vellen: van hoog naar laag, in rijen. Elk vel wordt niet hoger dan nodig, want ook een leeg
 * stuk kost geheugen op de grafische kaart.
 */
export function verdeelOverVellen(beelden: readonly { b: number; h: number }[]): { plekken: Plek[]; vellen: Maat[] } {
  const rijen: { x: number; y: number; h: number; vel: number }[] = [];
  const vellen: Maat[] = [];
  const plekken: Plek[] = [];
  const volgorde = beelden.map((_, i) => i).sort((p, q) => beelden[q]!.h - beelden[p]!.h || beelden[q]!.b - beelden[p]!.b);
  for (const i of volgorde) {
    const [b, h] = [Math.ceil(beelden[i]!.b), Math.ceil(beelden[i]!.h)];
    if (b > VEL_PX || h > VEL_PX) throw new Error('Een bord is groter dan het vel');
    let rij = rijen.find(({ x }) => x + b <= VEL_PX);
    if (!rij) {
      if (!vellen.length || vellen.at(-1)!.hoog + TUSSEN_PX + h > VEL_PX) vellen.push({ breed: VEL_PX, hoog: -TUSSEN_PX });
      const vel = vellen.at(-1)!;
      rij = { x: 0, y: vel.hoog + TUSSEN_PX, h, vel: vellen.length - 1 };
      vel.hoog = rij.y + h;
      rijen.push(rij);
    }
    plekken[i] = { x: rij.x, y: rij.y, b, h, vel: rij.vel };
    rij.x += b + TUSSEN_PX;
  }
  return { plekken, vellen };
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
export function plak(vlak: Oppervlak, vel: Maat, { x, y, b, h }: Uitsnede, [breed, hoog]: [number, number], stand: Stand) {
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

/** Een beeld voor op het vel, met alle plekken in het station waar het hangt. */
export interface Beeld {
  readonly b: number;
  readonly h: number;
  readonly teken: (stift: Stift) => void;
  readonly hangt: { laag: Laag; maat: [number, number]; stand: Stand }[];
}

function* maakMateriaal(vel: Maat, tekeningen: readonly Tekening[]): Werk<THREE.MeshStandardMaterial> {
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
  private readonly bekend = new Map<string, Beeld>();

  /** Een beeld met dezelfde sleutel staat maar één keer op het vel. */
  beeld(sleutel: string, b: number, h: number, teken: (stift: Stift) => void): Beeld {
    let beeld = this.bekend.get(sleutel);
    if (!beeld) this.bekend.set(sleutel, (beeld = { b, h, teken, hangt: [] }));
    return beeld;
  }

  hang(laag: Laag, beeld: Beeld, maat: [number, number], stand: Stand) {
    beeld.hangt.push({ laag, maat, stand });
  }

  * bouw(diepGrens: number): Werk<Gelaagd[]> {
    const beelden = [...this.bekend.values()].filter(({ hangt }) => hangt.length > 0);
    const { plekken, vellen } = verdeelOverVellen(beelden);
    const uit: Gelaagd[] = [];
    for (const [nummer, vel] of vellen.entries()) {
      const [lagen, tekeningen] = [LEEG(), [] as Tekening[]];
      beelden.forEach(({ hangt, teken }, i) => {
        const plek = plekken[i]!;
        if (plek.vel !== nummer) return;
        tekeningen.push({ plek, teken });
        for (const { laag, maat, stand } of hangt) plak(lagen[laag], vel, plek, maat, stand);
      });
      const [boven, onder] = [lagen.boven, lagen.onder].map((vlak) => (vlak.leeg ? [] : [vlak.bouw()]));
      uit.push(yield* maakGelaagd({ boven: boven!, onder: onder! }, yield* maakMateriaal(vel, tekeningen), diepGrens));
    }
    return uit;
  }
}
