import type { Punt } from '../../../spoor/spoorpad';

/** Zo ver van buiten zie je het plafond door het glas, en tot zo ver met losse latten. */
export const [VAN_BUITEN_M, LOSSE_LATTEN_M] = [90, 20];

/** Kolommen in de hal, buiten de looproutes van de poortjes, liften en deuren. */
export const KOLOMMEN: Punt[] = [
  [-14.3, -20], [14.3, -20], [-14.3, -8.4], [14.3, -8.4], [-14.3, 9.4], [14.3, 9.4], [1.6, -35.2], [-14.3, -35],
];

/**
 * Rond dakraam in de patio boven de hal. Plek, maat en hoogte zijn gemeten in de 3D Basisvoorziening van het Kadaster: een verhoogde
 * ronding van 23 vierkante meter. De gladde rand binnen, een halve meter breed in het vlak van de latten, komt van een foto van de
 * eigenaar.
 */
export const DAKRAAM = { v: -6.5, u: -11, r: 2.7, top: 11.03, rand: 3.25 } as const;

/** De hal zoals je hem van binnen ziet: tot de westwand en de noordwand. */
const RUIMTE: readonly Punt[] = [[-20.2, 13.7], [23.1, 13.6], [23.2, -13.4], [17, -39.8], [-20.2, -39.8]];
const ZIJDEN = RUIMTE.map(([v, u], i) => {
  const [w, t] = RUIMTE[(i + 1) % RUIMTE.length]!;
  const lang = Math.hypot(w - v, t - u);
  return { v, u, nv: (t - u) / lang, nu: (v - w) / lang };
});

/** Ongeveer hoe ver een plek van de dichtstbijzijnde wand is; in de hoeken loopt het rond. Buiten de wanden nul. */
export function totWand(v: number, u: number): number {
  let som = 0;
  for (const zijde of ZIJDEN) {
    const ver = (v - zijde.v) * zijde.nv + (u - zijde.u) * zijde.nu;
    if (ver <= 0) return 0;
    som += ver ** -4;
  }
  return som ** -0.25;
}

/**
 * Hoogte aan de rand, iets verder de hal in waar de balie staat, en boven de vide; van foto's van de eigenaar. Tot `VLAK_M` van de
 * wand blijft het plafond laag, en op `HELLING_M` is het op zijn hoogst.
 */
const [RAND_Y, LAAG_Y, HOOG_Y, VLAK_M, HELLING_M] = [4.45, 4.15, 8, 6.5, 15.5];
const vloeiend = (deel: number) => {
  const t = Math.max(0, Math.min(1, deel));
  return t * t * (3 - 2 * t);
};

/** Onderkant van het gewelf: één grote bolle schaal, met een lichte golf erin. */
export function gewelfhoogte(v: number, u: number): number {
  const ver = totWand(v, u);
  const bol = vloeiend((ver - VLAK_M) / (HELLING_M - VLAK_M));
  return RAND_Y + (LAAG_Y - RAND_Y) * vloeiend(ver / VLAK_M) + (HOOG_Y - LAAG_Y) * bol + 0.3 * bol * Math.sin(v / 6.5) * Math.cos(u / 8);
}

/** Langs de randen is het gewelf glad en wit: smal langs het glas, breder langs de noord- en westwand. Geschat van foto's. */
const VRIJ_M = [0.7, 0.7, 0.7, 1.5, 1.5] as const;
/** Om een zuil zit een smalle ring. */
const ZUIL_VRIJ_M = 0.55;

/** Hoe ver een plek binnen de gladde rand ligt, in keren de breedte van die rand; in de hoeken loopt het rond. */
function binnenRand(v: number, u: number): number {
  let som = 0;
  for (const [i, zijde] of ZIJDEN.entries()) {
    const ver = (v - zijde.v) * zijde.nv + (u - zijde.u) * zijde.nu;
    if (ver <= 0) return -1;
    som += (ver / VRIJ_M[i]!) ** -4;
  }
  return som ** -0.25 - 1;
}

/** Hoeveel meter een plek ongeveer binnen het vlak met latten ligt; onder nul is het plafond er glad. */
export function binnenLatten(v: number, u: number): number {
  return Math.min(binnenRand(v, u), ...KOLOMMEN.map(([kv, ku]) => Math.hypot(v - kv, u - ku) - ZUIL_VRIJ_M));
}
/** Hetzelfde voor het dakraam: boven nul is het de opening met zijn rand. */
export const binnenDakraam = (v: number, u: number): number => DAKRAAM.rand - Math.hypot(v - DAKRAAM.v, u - DAKRAAM.u);

/** Stukken van een lijn langs `u` waar latten hangen. */
export function latstukken(u: number, van: number, tot: number, fijn = 0.1): [number, number][] {
  const stukken: [number, number][] = [];
  let begin: number | null = null;
  for (let v = van; v <= tot + fijn; v += fijn) {
    const lat = v <= tot && binnenLatten(v, u) > 0 && binnenDakraam(v, u) < 0;
    if (lat && begin === null) begin = v;
    if (!lat && begin !== null) {
      if (v - fijn - begin > 0.4) stukken.push([begin, v - fijn]);
      begin = null;
    }
  }
  return stukken;
}

/** Cirkel als veelhoek, voor openingen in vloeren en daken. */
export const cirkel = (v: number, u: number, r: number, zijden = 40): Punt[] =>
  Array.from({ length: zijden }, (_, i) => [v + Math.cos((i / zijden) * Math.PI * 2) * r, u + Math.sin((i / zijden) * Math.PI * 2) * r]);
