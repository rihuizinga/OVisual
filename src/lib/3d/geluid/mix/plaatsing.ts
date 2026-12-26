import type { Plaats } from '../../wereld/typen';

export const OORHOOGTE_M = 1.6;
const GELUIDSSNELHEID = 343;
/** Sneller dan dit is geen beweging maar verspringen, zoals bij aankomen op een ander station. */
const SPRONG_MS = 120;
const [HELDER_HZ, DOF_HZ] = [18_000, 900];

export const getalOf = (waarde: number, anders = 0) => (Number.isFinite(waarde) ? waarde : anders);
export const begrens = (waarde: number, laag: number, hoog: number) => Math.min(hoog, Math.max(laag, getalOf(waarde, laag)));

export interface Oor {
  plek: Plaats;
  /** 0 is noord, rechtsom, in radialen. */
  hoek: number;
}

export interface Bereik {
  /** Tot hier even hard. */
  dichtbij: number;
  /** Vanaf hier onhoorbaar. */
  ver: number;
}

export interface Plaatsing {
  /** Van 0 tot 1. */
  volume: number;
  /** -1 is links, 1 is rechts. */
  pan: number;
  /** Hierboven hoor je niets meer: ver weg en achter je klinkt doffer. */
  helderHz: number;
}

export const OVERAL: Plaatsing = { volume: 1, pan: 0, helderHz: HELDER_HZ };

export function afstandTot({ plek }: Oor, bron: Plaats): number {
  return getalOf(Math.hypot(bron.x - plek.x, bron.y - plek.y - OORHOOGTE_M, bron.z - plek.z), Infinity);
}

export function plaats(oor: Oor, bron: Plaats, { dichtbij, ver }: Bereik): Plaatsing {
  const afstand = afstandTot(oor, bron);
  if (afstand >= ver) return { volume: 0, pan: 0, helderHz: DOF_HZ };
  const [dx, dz] = [bron.x - oor.plek.x, bron.z - oor.plek.z];
  const [sin, cos] = [Math.sin(getalOf(oor.hoek)), Math.cos(getalOf(oor.hoek))];
  const [rechts, voor] = [dx * cos + dz * sin, dx * sin - dz * cos];
  // Vlak naast je mag een geluid niet van oor naar oor springen.
  const breedte = Math.max(afstand, dichtbij);
  const deel = afstand / ver;
  const rand = 1 - deel ** 4;
  const achter = 1 - 0.35 * Math.max(0, -voor / breedte);
  return {
    volume: (dichtbij / Math.max(dichtbij, afstand)) * rand,
    pan: begrens((rechts / breedte) * 0.85, -0.85, 0.85),
    helderHz: Math.max(DOF_HZ, HELDER_HZ * Math.exp(-2.6 * deel) * achter),
  };
}

/** Het punt van een trein dat het dichtst bij je is. */
export function dichtstbij(oor: Oor, a: Plaats, b: Plaats): Plaats {
  const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
  const lengte2 = dx * dx + dy * dy + dz * dz;
  if (!(lengte2 > 0)) return a;
  const t = begrens(((oor.plek.x - a.x) * dx + (oor.plek.y - a.y) * dy + (oor.plek.z - a.z) * dz) / lengte2, 0, 1);
  return { x: a.x + dx * t, y: a.y + dy * t, z: a.z + dz * t };
}

/** Hoger als iets naar je toe komt, lager als het weggaat. Iets zachter dan echt, want de trein is lang. */
export function doppler(afstandNu: number, afstandEerder: number, sec: number): number {
  const weg = getalOf((afstandNu - afstandEerder) / sec);
  if (Math.abs(weg) > SPRONG_MS) return 1;
  return GELUIDSSNELHEID / (GELUIDSSNELHEID + weg * 0.8);
}
