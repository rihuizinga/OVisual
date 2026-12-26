import type { Punt } from '../../spoor/spoorpad';
import { maakVlakvraag } from '../rand';
import { voltooi, type Werk } from '../werk';

/** Halve breedte van de ruimte die een trein nodig heeft: hier ligt nooit een vloer. */
export const SPOORRUIMTE_M = 1.5;
const VAK_M = 6;
const DWARS = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map((deel) => deel * SPOORRUIMTE_M);

export interface Spoorruimte {
  /** Afstand tot het midden van het dichtstbijzijnde spoor, of Infinity als dat verder dan een paar meter is. */
  tot: (x: number, z: number) => number;
  /** Smalle vlakken over de sporen, alleen waar die in of vlak langs dit vlak lopen. */
  stroken: (vlak: readonly Punt[]) => Werk<Punt[][]>;
}

export function* legSpoorruimte(lijnen: readonly (readonly Punt[])[]): Werk<Spoorruimte> {
  const vakken = new Map<string, [Punt, Punt][]>();
  const vak = (x: number, z: number) => `${Math.floor(x / VAK_M)}/${Math.floor(z / VAK_M)}`;
  const stukken = lijnen.flatMap((lijn) => lijn.slice(1).map((b, i): [Punt, Punt] => [lijn[i]!, b]));
  for (const stuk of stukken) {
    yield;
    const [a, b] = stuk;
    const delen = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
    const geraakt = new Set<string>();
    for (let i = 0; i <= delen; i++) {
      const [x, z] = [a[0] + ((b[0] - a[0]) * i) / delen, a[1] + ((b[1] - a[1]) * i) / delen];
      for (const dx of [-3, 0, 3]) for (const dz of [-3, 0, 3]) geraakt.add(vak(x + dx, z + dz));
    }
    for (const plek of geraakt) vakken.set(plek, [...(vakken.get(plek) ?? []), stuk]);
  }

  return {
    tot(x, z) {
      let kleinst = Infinity;
      for (const [a, b] of vakken.get(vak(x, z)) ?? []) {
        const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
        kleinst = Math.min(kleinst, Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z));
      }
      return kleinst;
    },
    * stroken(vlak) {
      const ligtErin = maakVlakvraag([vlak]);
      const [xs, zs] = [vlak.map(([x]) => x), vlak.map(([, z]) => z)];
      const grens = [Math.min(...xs) - 3, Math.max(...xs) + 3, Math.min(...zs) - 3, Math.max(...zs) + 3] as const;
      const ver = ([ax, az]: Punt, [bx, bz]: Punt) =>
        Math.max(ax, bx) < grens[0] || Math.min(ax, bx) > grens[1] || Math.max(az, bz) < grens[2] || Math.min(az, bz) > grens[3];
      const uit: Punt[][] = [];
      for (const [a, b] of stukken) {
        if (ver(a, b)) continue;
        yield;
        const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (lengte < 0.01) continue;
        const [rx, rz] = [(b[0] - a[0]) / lengte, (b[1] - a[1]) / lengte];
        const plek = (langs: number, opzij: number): Punt => [a[0] + rx * langs - rz * opzij, a[1] + rz * langs + rx * opzij];
        // Ook net voorbij het eind kijken: bij een kopspoor staat daar het stootblok.
        const geraakt = Array.from({ length: Math.ceil(lengte) + 3 }, (_, i) => Math.min(i - 1, lengte + 1))
          .filter((langs) => DWARS.some((opzij) => ligtErin(...plek(langs, opzij))));
        if (geraakt.length === 0) continue;
        const [van, tot] = [geraakt[0]! - 1.2, geraakt.at(-1)! + 1.2];
        uit.push([plek(van, -SPOORRUIMTE_M), plek(tot, -SPOORRUIMTE_M), plek(tot, SPOORRUIMTE_M), plek(van, SPOORRUIMTE_M)]);
      }
      return uit;
    },
  };
}

export const maakSpoorruimte = (lijnen: readonly (readonly Punt[])[]): Spoorruimte => voltooi(legSpoorruimte(lijnen));
