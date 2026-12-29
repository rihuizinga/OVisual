import { klem, kortsteDraai } from '@/lib/rekenen/getal';

/** Een snelheid of een stuk weg over de grond, in meters. */
export type Pijl = readonly [x: number, z: number];

/** Zo traag verandert iemand van snelheid of richting, in tellen. */
const TRAAG_S = 0.45;
/** Zoveel harder of zachter gaat iemand per meter die hij van zijn plek is, en hooguit zoveel. */
const [PER_M, HOOGSTENS_MS] = [1.1, 3.5];
/** Loopt iemand voor, dan houdt die in; omkeren doet die niet. */
const INHOUDEN = 0.4;
/** Onder dit tempo zegt de beweging niets meer over de kant die iemand op kijkt. */
const KIJKT_MS = 0.35;
const DRAAI_PER_SEC = 2.6;

const lang = ([x, z]: Pijl) => Math.hypot(x, z);
export const naarHoek = ([x, z]: Pijl) => Math.atan2(x, -z);

/** Draait rustig naar een kant toe. `traag` is in tellen. */
export const drijf = (hoek: number, naar: number, sec: number, traag: number) =>
  hoek + kortsteDraai(naar - hoek) * (1 - Math.exp(-sec / traag));

/** Hoe hard iemand wil: net zo hard als jij, en een beetje bij naar zijn eigen plek. */
export function wens(over: Pijl, met: Pijl): Pijl {
  const hard = lang(met);
  const bij = Math.min(PER_M, HOOGSTENS_MS / Math.max(lang(over), 0.01));
  const [x, z] = [met[0] + over[0] * bij, met[1] + over[1] * bij];
  if (hard < KIJKT_MS) return [x, z];
  const [rx, rz] = [met[0] / hard, met[1] / hard];
  const vooruit = x * rx + z * rz;
  const tekort = Math.max(0, hard * INHOUDEN - vooruit);
  return [x + rx * tekort, z + rz * tekort];
}

/** Van de snelheid van net naar de snelheid die iemand wil, zonder schokken. */
export function versnel(nu: Pijl, wil: Pijl, sec: number, traag = TRAAG_S): Pijl {
  const deel = 1 - Math.exp(-sec / traag);
  return [nu[0] + (wil[0] - nu[0]) * deel, nu[1] + (wil[1] - nu[1]) * deel];
}

/** Je kijkt waar je loopt. Wie bijna stilstaat, blijft dezelfde kant op kijken. */
export function kijkMee(hoek: number, vaart: Pijl, sec: number): number {
  if (lang(vaart) < KIJKT_MS) return hoek;
  return hoek + klem(kortsteDraai(naarHoek(vaart) - hoek), -DRAAI_PER_SEC * sec, DRAAI_PER_SEC * sec);
}
