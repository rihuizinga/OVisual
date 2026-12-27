import type * as THREE from 'three';
import { plekVan, schrijfBotten, zetBotten } from '../beweging/botten';
import { BOTMAAT } from '../beweging/gewrichten';
import type { Pose } from '../beweging/pose';
import { AANTAL_BOTTEN, BOT, KNOKKELS } from '../vorm/skelet';
import { DEEL } from '../vorm/stof';
import type { V3 } from '../vorm/veld';

/**
 * Een beeld van steen of brons: één vorm in een vaste houding, zonder botten, textuur of kleur. In meters, met de voeten op
 * y = 0, x naar rechts en het gezicht naar +z.
 */
export interface Beeld {
  plek: Float32Array;
  normaal: Float32Array;
  index: Uint32Array;
  /** Per hoek: 1 voor wat een andere kleur mag krijgen, zoals een zwaard, en anders 0. */
  sier: Uint8Array;
}

const STAAN = { x: 0, y: 0, z: 0, hoek: Math.PI, schaal: 1, hoofd: 1 };

/** Midden van de vuist in de wereld, voor wat een beeld vasthoudt. */
export function vuist(pose: Pose, kant: 'links' | 'rechts'): V3 {
  zetBotten(pose, STAAN);
  const [x, y, z] = KNOKKELS;
  return [...plekVan(kant === 'links' ? BOT.handL : BOT.handR, kant === 'links' ? -x : x, y, z)] as unknown as V3;
}

/** Een onderdeel van iemand die in de houding meebuigt. */
export interface Stuk {
  vorm: THREE.BufferGeometry;
  /** Met veel minder driehoeken. */
  grof?: boolean;
  sier?: boolean;
  /** Staat al op zijn plek in de wereld en buigt niet mee, zoals een staf. */
  los?: boolean;
}

/** Zet één hoek met zijn botten op zijn plek; `w` 0 is een richting in plaats van een plek. */
function buig(botten: Float32Array, vorm: THREE.BufferGeometry, naam: 'position' | 'normal', i: number): [number, number, number] {
  const [bron, bot, deel] = [vorm.getAttribute(naam), vorm.getAttribute('bot'), vorm.getAttribute('gewicht')];
  const [x, y, z, w] = [bron.getX(i), bron.getY(i), bron.getZ(i), naam === 'position' ? 1 : 0];
  const uit: [number, number, number] = [0, 0, 0];
  for (let k = 0; k < 4; k++) {
    const mee = deel.getComponent(i, k);
    const b = bot.getComponent(i, k) * BOTMAAT;
    if (mee === 0) continue;
    for (let r = 0; r < 3; r++) {
      const rij = b + r * 4;
      uit[r]! += mee * (botten[rij]! * x + botten[rij + 1]! * y + botten[rij + 2]! * z + botten[rij + 3]! * w);
    }
  }
  return uit;
}

/**
 * Legt alle stukken in deze houding en plakt ze aan elkaar. Alleen de hoeken die echt in een driehoek zitten, blijven over.
 * `leg` brengt daarna nog de handen naar hun plek.
 */
export function* bakBeeld(pose: Pose, stukken: readonly Stuk[], leg?: (p: Pose) => void): Generator<void, Beeld> {
  // Mensen kijken naar -z; een beeld kijkt naar wie ervoor staat.
  zetBotten(pose, STAAN);
  leg?.(pose);
  const botten = new Float32Array(AANTAL_BOTTEN * BOTMAAT);
  schrijfBotten(botten, 0);
  const [plek, normaal, index, sier]: [number[], number[], number[], number[]] = [[], [], [], []];
  for (const { vorm, grof, sier: mooi, los } of stukken) {
    const zet = (naam: 'position' | 'normal', i: number) => {
      const bron = vorm.getAttribute(naam);
      return los ? ([bron.getX(i), bron.getY(i), bron.getZ(i)] as const) : buig(botten, vorm, naam, i);
    };
    const bron = grof ? (vorm.userData.grof as Uint32Array) : vorm.index!.array;
    const soort = vorm.getAttribute('soort');
    const nieuw = new Map<number, number>();
    const neem = (i: number) => {
      const was = nieuw.get(i);
      if (was !== undefined) return was;
      const nr = plek.length / 3;
      nieuw.set(i, nr);
      plek.push(...zet('position', i));
      const n = zet('normal', i);
      const lengte = Math.hypot(...n) || 1;
      normaal.push(n[0] / lengte, n[1] / lengte, n[2] / lengte);
      sier.push(mooi ? 1 : 0);
      return nr;
    };
    for (let t = 0; t < bron.length; t += 3) {
      if (t % 600 === 0) yield;
      // Wat iemand alleen soms draagt, hoort niet bij een beeld.
      if (soort.getY(bron[t]!) !== DEEL.altijd) continue;
      index.push(neem(bron[t]!), neem(bron[t + 1]!), neem(bron[t + 2]!));
    }
  }
  return { plek: new Float32Array(plek), normaal: new Float32Array(normaal), index: new Uint32Array(index), sier: new Uint8Array(sier) };
}
