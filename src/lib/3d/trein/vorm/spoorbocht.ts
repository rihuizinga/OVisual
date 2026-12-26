import * as THREE from 'three';
import type { PadPlek } from '../../spoor/spoorpad';

/** Aantal punten waarmee we het spoor onder de trein beschrijven. */
export const PUNTEN = 48;

const DOOS = new THREE.Box3();
const NUL = new THREE.Vector3(0, 0.2, -1.45);

export interface TreinPlek {
  /** Meters vanaf de voorkant van de trein. */
  langs: number;
  /** Rechts, als je van voor naar achter kijkt. */
  opzij: number;
  /** Boven het spoor. */
  hoogte: number;
}

/**
 * Het spoor onder de trein. De grafische kaart buigt de trein met precies dezelfde punten, dus wie met `naarWereld`
 * wordt neergezet, staat echt op de vloer die je ziet.
 */
export class Spoorbocht {
  readonly punten = Array.from({ length: PUNTEN }, () => new THREE.Vector4(0, 0, 1, 0));
  readonly stap: number;
  /** Hier staat de groep van de trein: bij de neus, op spoorhoogte. */
  readonly nul = new THREE.Vector3();

  readonly lengte: number;

  constructor(lengte: number) {
    this.lengte = lengte;
    this.stap = lengte / (PUNTEN - 1);
  }

  /** `plekOp` loopt van voor naar achter; 0 is de neus. */
  leg(plekOp: (langs: number) => PadPlek, spoorhoogte: number) {
    const voor = plekOp(0);
    this.nul.set(voor.x, spoorhoogte, voor.z);
    this.punten.forEach((punt, i) => {
      const { x, z, dx, dz } = plekOp(i * this.stap);
      punt.set(x - voor.x, z - voor.z, dx, dz);
    });
  }

  private op(langs: number) {
    const deel = Math.max(0, Math.min(PUNTEN - 1.001, langs / this.stap));
    const i = Math.floor(deel);
    const [a, b, t] = [this.punten[i]!, this.punten[i + 1]!, deel - i];
    const [dx, dz] = [a.z + (b.z - a.z) * t, a.w + (b.w - a.w) * t];
    const lang = Math.hypot(dx, dz) || 1;
    // Voorbij neus of staart gaat het spoor rechtdoor.
    const over = (langs / this.stap - deel) * this.stap;
    const [vx, vz] = Math.abs(over) > 0.002 * this.stap ? [(dx / lang) * over, (dz / lang) * over] : [0, 0];
    return { x: a.x + (b.x - a.x) * t + vx, z: a.y + (b.y - a.y) * t + vz, dx: dx / lang, dz: dz / lang };
  }

  naarWereld({ langs, opzij, hoogte }: TreinPlek): { x: number; y: number; z: number } {
    const { x, z, dx, dz } = this.op(langs);
    return { x: this.nul.x + x - dz * opzij, y: this.nul.y + hoogte, z: this.nul.z + z + dx * opzij };
  }

  /** Kijkrichting in de wereld (0 is noord, rechtsom) van iemand die in de trein `[langs, opzij]` op kijkt. */
  hoek(langs: number, [vooruit, zij]: readonly [number, number]): number {
    const { dx, dz } = this.op(langs);
    return Math.atan2(dx * vooruit - dz * zij, -(dz * vooruit + dx * zij));
  }

  /** Ligt deze plek voor de neus? Zo weten we of de trein vooruit of achteruit rijdt. */
  vooruit(x: number, z: number): boolean {
    const { z: dx, w: dz } = this.punten[0]!;
    return (x - this.nul.x) * dx + (z - this.nul.z) * dz < 0;
  }

  /** Afstand tot waar een straal de trein raakt, of null. Een handvol dozen langs de bocht is precies genoeg voor een tik. */
  raak(straal: THREE.Ray): number | null {
    let dichtst: number | null = null;
    const sprong = 6;
    for (let i = 0; i < PUNTEN - 1; i += sprong) {
      const [a, b] = [this.punten[i]!, this.punten[Math.min(PUNTEN - 1, i + sprong)]!];
      const lang = Math.hypot(b.x - a.x, b.y - a.y);
      const stand = new THREE.Matrix4().makeRotationY(-Math.atan2(b.y - a.y, b.x - a.x))
        .setPosition(this.nul.x + a.x, this.nul.y, this.nul.z + a.y);
      DOOS.set(NUL, new THREE.Vector3(lang, 4.6, 1.45));
      const punt = straal.clone().applyMatrix4(stand.clone().invert()).intersectBox(DOOS, new THREE.Vector3());
      if (!punt) continue;
      const afstand = punt.applyMatrix4(stand).distanceTo(straal.origin);
      if (dichtst === null || afstand < dichtst) dichtst = afstand;
    }
    return dichtst;
  }

  naarTrein({ x, y, z }: { x: number; y: number; z: number }): TreinPlek {
    const [px, pz] = [x - this.nul.x, z - this.nul.z];
    let beste = 0;
    let dichtst = Infinity;
    this.punten.forEach((punt, i) => {
      const d = (punt.x - px) ** 2 + (punt.y - pz) ** 2;
      if (d < dichtst) [dichtst, beste] = [d, i];
    });
    const eind = (PUNTEN - 1) * this.stap;
    let langs = beste * this.stap;
    for (let i = 0; i < 6; i++) {
      const hier = this.op(langs);
      langs += (px - hier.x) * hier.dx + (pz - hier.z) * hier.dz;
      if (langs < 0 || langs > eind) break;
    }
    const hier = this.op(langs);
    return { langs, opzij: (pz - hier.z) * hier.dx - (px - hier.x) * hier.dz, hoogte: y - this.nul.y };
  }
}
