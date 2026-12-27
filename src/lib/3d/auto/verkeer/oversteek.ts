import type { Mens } from './zicht';
import { plekIn, type Padplek, type Stuk } from './rijnet';

/** Een oversteekplaats op een rijstrook, in meters vanaf het begin. */
export interface Oversteek { van: number; tot: number; midden: Padplek }

const STAP_M = 0.7;
/** Zo ver van het midden van de strook, en zo ver naast de oversteek, kijken we of er iemand aankomt. */
const [OPZIJ_M, ERNAAST_M] = [4.5, 1.5];
/** Wie langzamer gaat, staat te wachten of te kijken. */
const LOOPT_MS = 0.2;

/** Zoekt waar deze strook over een oversteekplaats gaat. */
export function zoekOversteken({ punten, lengte }: Stuk, isOversteek: (x: number, z: number) => boolean): Oversteek[] {
  const uit: Oversteek[] = [];
  let van: number | null = null;
  for (let langs = 0; langs <= lengte + STAP_M; langs += STAP_M) {
    const { x, z } = plekIn(punten, langs);
    const erop = langs <= lengte && isOversteek(x, z);
    if (erop) van ??= langs;
    if (erop || van === null) continue;
    uit.push({ van, tot: langs, midden: plekIn(punten, (van + langs) / 2) });
    van = null;
  }
  return uit;
}

/** Loopt deze persoon op de oversteek of ernaartoe? Wie ernaast staat te wachten, houdt het verkeer niet op. */
export function steektOver({ midden: { x, z, hoek }, van, tot }: Oversteek, mens: Mens): boolean {
  const [s, c, dx, dz] = [Math.sin(hoek), Math.cos(hoek), mens.x - x, mens.z - z];
  const [vooruit, rechts] = [dx * s - dz * c, dx * c + dz * s];
  if (Math.abs(vooruit) > (tot - van) / 2 + ERNAAST_M || Math.abs(rechts) > OPZIJ_M || mens.snelheid < LOOPT_MS) return false;
  const naarRechts = Math.sin(mens.hoek) * c - Math.cos(mens.hoek) * s;
  return naarRechts * Math.sign(rechts) < -0.3;
}
