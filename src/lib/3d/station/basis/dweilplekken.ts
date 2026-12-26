import type { Punt } from '../../spoor/spoorpad';
import { ligtBinnen } from './vlakzoeker';
import type { Werk } from '../../navigatie/werk';
import type { Hindernis, Plaats, Vloer, Vloersoort } from '../../wereld/typen';
import type { Stelsel } from './stelsel';

/** Afstand tussen twee plekken langs en dwars, per soort vloer; een perron is lang en smal. */
const RASTER: Partial<Record<Vloersoort, readonly [dwars: number, langs: number]>> = { hal: [6, 6], gang: [5, 5], perron: [3, 14] };
/** Zo veel ruimte heeft iemand met een dweil nodig, tot meubels en tot de rand van de vloer. */
const VRIJ_M = 0.9;
const RONDOM = Array.from({ length: 8 }, (_, i): Punt => [Math.cos((i * Math.PI) / 4) * VRIJ_M, Math.sin((i * Math.PI) / 4) * VRIJ_M]);

function isVrij([x, z]: Punt, y: number, { vlak, hoogte, gaten = [] }: Vloer, hindernissen: readonly Hindernis[]) {
  const inDeWeg = hindernissen.filter(({ van, tot }) => van < y + 1.5 && tot > y + 0.1);
  return [[0, 0] as Punt, ...RONDOM].every(([dx, dz]) => {
    const punt: Punt = [x + dx, z + dz];
    // Op een helling dweilt niemand.
    if (Math.abs(hoogte(...punt) - y) > 0.01) return false;
    return ligtBinnen(punt, vlak) && !gaten.some((gat) => ligtBinnen(punt, gat)) && !inDeWeg.some((ding) => ligtBinnen(punt, ding.vlak));
  });
}

/** Plekken op open vloer waar een schoonmaker kan dweilen, op volgorde van een ronde: heen en weer over elke vloer. */
export function* maakDweilplekken(stelsel: Stelsel, vloeren: readonly Vloer[], hindernissen: readonly Hindernis[]): Werk<Plaats[]> {
  const plekken: Plaats[] = [];
  for (const vloer of vloeren) {
    const raster = RASTER[vloer.soort];
    if (!raster) continue;
    const [dwars, langs] = raster;
    const hoeken = vloer.vlak.map((punt) => stelsel.naarLokaal(punt));
    const grens = (as: 0 | 1) => [Math.min(...hoeken.map((hoek) => hoek[as])), Math.max(...hoeken.map((hoek) => hoek[as]))] as const;
    const [[v0, v1], [u0, u1]] = [grens(0), grens(1)];
    for (let u = u0 + langs / 2, rij = 0; u < u1; u += langs, rij++) {
      const aantal = Math.max(1, Math.floor((v1 - v0) / dwars));
      for (let i = 0; i < aantal; i++) {
        const v = v0 + ((rij % 2 ? aantal - 1 - i : i) + 0.5) * ((v1 - v0) / aantal);
        const [x, z] = stelsel.naarWereld(v, u);
        const y = vloer.hoogte(x, z);
        if (isVrij([x, z], y, vloer, hindernissen)) plekken.push({ x, y, z });
      }
      yield;
    }
  }
  return plekken;
}
