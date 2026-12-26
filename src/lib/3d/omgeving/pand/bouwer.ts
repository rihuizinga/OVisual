import type { Kleur, Tegeluitkomst } from './typen';

/** Wat voor alle drie de hoeken van een driehoek gelijk is. */
export interface Verf {
  gebouw: number;
  kleur: Kleur;
  materiaal: number;
  detail: readonly [raam: number, plint: number, zaad: number, onder: number];
}

type Viertal = readonly [number, number, number, number];
export type Plek3 = readonly [number, number, number];

const GEEN_RAND = [0.02, 0.02, 0.02] as const;

/** Verzamelt losse driehoeken in rijen getallen die vanzelf groeien. */
export function maakBouwer(verwacht: number) {
  let ruimte = verwacht * 3;
  let aantal = 0;
  let uit = maakRijen(ruimte);

  function maakRijen(hoeken: number): Tegeluitkomst {
    return {
      plek: new Float32Array(hoeken * 3), normaal: new Float32Array(hoeken * 3), gebouw: new Float32Array(hoeken),
      vlak: new Float32Array(hoeken * 4), rand: new Float32Array(hoeken * 3), verf: new Uint8Array(hoeken * 4),
      detail: new Uint8Array(hoeken * 4),
    };
  }
  function groei() {
    const oud = uit;
    ruimte = Math.ceil(ruimte * 1.5) + 3;
    uit = maakRijen(ruimte);
    for (const naam of Object.keys(oud) as (keyof Tegeluitkomst)[]) uit[naam].set(oud[naam] as never);
  }
  const naarByte = (waarde: number) => Math.max(0, Math.min(255, Math.round(waarde)));

  function hoek(plek: Plek3, normaal: Plek3, vlak: Viertal, rand: readonly number[], verf: Verf) {
    if (aantal >= ruimte) groei();
    uit.plek.set(plek, aantal * 3);
    uit.normaal.set(normaal, aantal * 3);
    uit.vlak.set(vlak, aantal * 4);
    uit.rand.set(rand, aantal * 3);
    uit.gebouw[aantal] = verf.gebouw;
    uit.verf.set([...verf.kleur.map(naarByte), verf.materiaal], aantal * 4);
    uit.detail.set(verf.detail.map(naarByte), aantal * 4);
    aantal++;
  }

  return {
    hoek,
    /** Vierhoek met de klok mee gezien vanaf de achterkant; `u` en `v` lopen in meters over het vlak. */
    vierhoek(hoeken: readonly [Plek3, Plek3, Plek3, Plek3], normaal: Plek3, verf: Verf, maat: readonly [number, number], v0 = 0) {
      const [breed, hoog] = maat;
      const uv = [[0, v0], [breed, v0], [breed, v0 + hoog], [0, v0 + hoog]] as const;
      for (const i of [0, 1, 2, 0, 2, 3] as const) hoek(hoeken[i], normaal, [uv[i][0], uv[i][1], breed, v0 + hoog], GEEN_RAND, verf);
    },
    klaar(): Tegeluitkomst {
      return {
        plek: uit.plek.slice(0, aantal * 3), normaal: uit.normaal.slice(0, aantal * 3), gebouw: uit.gebouw.slice(0, aantal),
        vlak: uit.vlak.slice(0, aantal * 4), rand: uit.rand.slice(0, aantal * 3), verf: uit.verf.slice(0, aantal * 4),
        detail: uit.detail.slice(0, aantal * 4),
      };
    },
  };
}
export type Bouwer = ReturnType<typeof maakBouwer>;

/** Doos op het dak, gedraaid om de hoogte-as; zonder bodem. */
export function doos(bouwer: Bouwer, [x, y, z]: Plek3, maat: Plek3, hoek: number, verf: Verf, dek = verf) {
  const [c, s] = [Math.cos(hoek), Math.sin(hoek)];
  const [b, h, d] = [maat[0] / 2, maat[1], maat[2] / 2];
  const punt = (px: number, py: number, pz: number): Plek3 => [x + px * c + pz * s, y + py, z - px * s + pz * c];
  const richting = (px: number, pz: number): Plek3 => [px * c + pz * s, 0, -px * s + pz * c];
  const zijden = [[-b, d, b, d, 0, 1], [b, d, b, -d, 1, 0], [b, -d, -b, -d, 0, -1], [-b, -d, -b, d, -1, 0]] as const;
  for (const [x0, z0, x1, z1, nx, nz] of zijden) {
    const breed = Math.hypot(x1 - x0, z1 - z0);
    bouwer.vierhoek([punt(x0, 0, z0), punt(x1, 0, z1), punt(x1, h, z1), punt(x0, h, z0)], richting(nx, nz), verf, [breed, h], 4);
  }
  bouwer.vierhoek([punt(-b, h, d), punt(b, h, d), punt(b, h, -d), punt(-b, h, -d)], [0, 1, 0], dek, [maat[0], maat[2]]);
}
