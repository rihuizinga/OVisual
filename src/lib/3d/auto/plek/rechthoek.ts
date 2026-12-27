import type { Punt } from '../../spoor/spoorpad';

/** Een rechthoek op straat, met het midden, de rijrichting en de halve maten. */
export interface Rechthoek {
  x: number;
  z: number;
  /** Rijrichting als eenheidsvector. */
  langs: Punt;
  halfLang: number;
  halfBreed: number;
}

/** Een plek in de maten van de rechthoek zelf: vooruit en naar rechts. */
export const inRechthoek = ({ x, z, langs: [lx, lz] }: Rechthoek, [px, pz]: Punt): Punt =>
  [(px - x) * lx + (pz - z) * lz, -(px - x) * lz + (pz - z) * lx];

/** Punten op `deel` van de halve maten: 1 is de rand. */
export function hoeken({ x, z, langs: [lx, lz], halfLang, halfBreed }: Rechthoek, extra = 0): Punt[] {
  const [a, b] = [halfLang + extra, halfBreed + extra];
  return ([[a, -b], [a, b], [-a, b], [-a, -b]] as const).map(([v, r]): Punt => [x + v * lx - r * lz, z + v * lz + r * lx]);
}

/** Hoe ver een punt van de rechthoek ligt; 0 erop. */
export function afstandTot(vlak: Rechthoek, punt: Punt): number {
  const [vooruit, rechts] = inRechthoek(vlak, punt);
  return Math.hypot(Math.max(0, Math.abs(vooruit) - vlak.halfLang), Math.max(0, Math.abs(rechts) - vlak.halfBreed));
}

/** Liggen twee rechthoeken over elkaar? Ze doen dat als er op geen van de vier richtingen ruimte tussen zit. */
export function raken(a: Rechthoek, b: Rechthoek): boolean {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const ver = Math.hypot(dx, dz);
  if (ver > Math.hypot(a.halfLang, a.halfBreed) + Math.hypot(b.halfLang, b.halfBreed)) return false;
  const reik = ({ langs: [lx, lz], halfLang, halfBreed }: Rechthoek, [ax, az]: Punt) =>
    Math.abs(lx * ax + lz * az) * halfLang + Math.abs(-lz * ax + lx * az) * halfBreed;
  return [a, b].every(({ langs: [lx, lz] }) => ([[lx, lz], [-lz, lx]] as Punt[]).every((as) =>
    Math.abs(dx * as[0] + dz * as[1]) < reik(a, as) + reik(b, as)));
}
