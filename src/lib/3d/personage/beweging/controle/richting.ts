import type { Plaats } from '../../../wereld/typen';
import { meng } from '../../vorm/veld';
import type { Handstand } from '../hand/inchecken';

type Richting = [number, number, number];
/** Hoe de hand moet staan, en hoe die nu staat; worden elk beeld opnieuw gevuld. */
export const wijst = { vingers: [0, 0, -1] as Richting, palm: [0, 1, 0] as Richting };
export const stand = { vingers: [0, 0, -1] as Richting, palm: [0, 1, 0] as Richting };

/** Mengt twee handstanden en zet de palm weer haaks op de vingers. */
export function mengStand(van: Handstand, naar: Handstand, w: number) {
  const { vingers: v, palm: p } = stand;
  for (let k = 0; k < 3; k++) {
    v[k] = meng(van.vingers[k]!, naar.vingers[k]!, w);
    p[k] = meng(van.palm[k]!, naar.palm[k]!, w);
  }
  const lv = Math.hypot(v[0], v[1], v[2]) || 1;
  for (let k = 0; k < 3; k++) v[k]! /= lv;
  const langs = v[0] * p[0] + v[1] * p[1] + v[2] * p[2];
  for (let k = 0; k < 3; k++) p[k]! -= v[k]! * langs;
  const lp = Math.hypot(p[0], p[1], p[2]) || 1;
  for (let k = 0; k < 3; k++) p[k]! /= lp;
}

/** Een richting in de wereld, gezien vanuit iemand die naar `hoek` kijkt. */
export function draaiTerug(uit: Richting, x: number, y: number, z: number, hoek: number) {
  const [ch, sh] = [Math.cos(hoek), Math.sin(hoek)];
  uit[0] = ch * x + sh * z;
  uit[1] = y;
  uit[2] = -sh * x + ch * z;
}

/** Het scherm schuin omhoog, gekanteld naar wie ernaar kijkt. */
export function toonAan(bij: Plaats, voor: Plaats, hoek: number) {
  const [dx, dz] = [voor.x - bij.x, voor.z - bij.z];
  const ver = Math.hypot(dx, dz) || 1;
  draaiTerug(wijst.palm, dx / ver, 0, dz / ver, hoek);
  const [opzij, diep] = [wijst.palm[0], wijst.palm[2]];
  wijst.palm[0] = opzij * 0.42;
  wijst.palm[1] = 0.88;
  wijst.palm[2] = diep * 0.3;
  wijst.vingers[0] = -0.25;
  wijst.vingers[1] = 0.1;
  wijst.vingers[2] = -0.96;
}
