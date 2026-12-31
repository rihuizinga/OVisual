import type { Punt } from '../../../../spoor/spoorpad';
import { dakhoogte, KEGEL, TRAP } from '../maten';

/**
 * De bibliotheek van binnen, naar de plattegronden en de doorsnede van Mecanoo (archiweb.cz). De tekening is op schaal gezet met de
 * kolommen: die staan 7,2 meter uit elkaar. `u` telt naar het oosten en `v` naar het zuiden, vanaf het midden van de kegel.
 */
const [COS, SIN] = [0.9973, 0.0729];
const [CX, CZ] = KEGEL.midden;
export const plek = (u: number, v: number): Punt => [CX + COS * u + SIN * v, CZ - SIN * u + COS * v];
export const naarPlan = ([x, z]: Punt): Punt => [COS * (x - CX) - SIN * (z - CZ), SIN * (x - CX) + COS * (z - CZ)];
/** Hoek in graden vanaf het noorden, met de klok mee. */
export const rond = (graden: number, r: number): Punt => {
  const h = (graden * Math.PI) / 180;
  return plek(Math.sin(h) * r, -Math.cos(h) * r);
};
export const hoekVan = (p: Punt): number => {
  const [u, v] = naarPlan(p);
  return (Math.atan2(u, -v) * 180) / Math.PI;
};
export const afstand = ([x, z]: Punt): number => Math.hypot(x - CX, z - CZ);

/** De vloer van de hal ligt zo hoog als de deur bovenaan de trap. */
export const HAL_Y = TRAP.hoog;
export const plafond = (p: Punt): number => dakhoogte(p) - 0.7;
/** Hier komt daglicht langs de kegel naar binnen. */
export const LICHTRING = 13.6;
export const KOLOM_M = 7.2;

const [NOORDPUNT, ZUIDPUNT] = [naarPlan(TRAP.deur[0]), naarPlan(TRAP.deur[1])];
/** De westwand loopt schuin; zo ver naar het westen staat hij op deze hoogte van de tekening. */
export const westwand = (v: number): Punt => [-15.3 - (17.2 * (v + 16.1)) / 52.5, v];
/** Hoeken van de hal, met de klok mee vanaf het noordwesten; het uitstekende deel in het westen is het portaal achter de deur. */
export const HAL = [
  westwand(-16.1), [16, -34.8], [16, 24.9], [-17.9, 27.7], [-17.9, 34], westwand(36.4),
  westwand(ZUIDPUNT[1]), ZUIDPUNT, NOORDPUNT, westwand(NOORDPUNT[1]),
] as const satisfies readonly Punt[];
export const HALRAND: readonly Punt[] = HAL.map(([u, v]) => plek(u, v));
/** Tot hier loopt de boekenwand achter de hal; daar kom je niet. */
export const [BOEKEN_U, BOEKEN_V] = [17.6, [-31.5, 20.8]] as const;

/** De kegel hangt met zijn onderkant boven de hal en wordt naar boven smaller. */
const [ONDER_Y, ONDER_R] = [6.65, 12.5];
export const KEGEL_ONDER = ONDER_Y;
export const KEGEL_TOP = 25;
export const kegelstraal = (y: number): number => ONDER_R - ((y - ONDER_Y) * (ONDER_R - KEGEL.boven)) / (KEGEL.rand - ONDER_Y);
/** Zo dik is de wand van de kegel. */
export const WAND_M = 0.35;

export interface Ring {
  y: number;
  /** Onderkant van deze vloer. */
  onder: number;
  /** Straal van het ronde gat in het midden. */
  gat: number;
  tapijt: string;
  stoelen: number;
}
/** De vier werkvloeren in de kegel. */
export const RINGEN: readonly Ring[] = [
  { y: 7.65, onder: ONDER_Y, gat: 3.35, tapijt: '#2c3f86', stoelen: 18 },
  { y: 11.1, onder: 10.65, gat: 3, tapijt: '#2c3f86', stoelen: 16 },
  { y: 14.5, onder: 14.05, gat: 2.6, tapijt: '#a08e72', stoelen: 14 },
  { y: 18, onder: 17.55, gat: 2.25, tapijt: '#a08e72', stoelen: 12 },
];

export interface Vlucht {
  /** Van en naar welke hoogte. */
  hoog: readonly [number, number];
  /** Begin en eind in graden. */
  hoek: readonly [number, number];
  /** Binnenkant en buitenkant. */
  straal: readonly [number, number];
}
/** Elke gebogen trap begint waar de vorige ophield, en draait met de klok mee omhoog. */
export const VLUCHTEN: readonly Vlucht[] = [
  { hoog: [HAL_Y, 7.65], hoek: [-41, 30], straal: [7.7, 9.7] },
  { hoog: [7.65, 11.1], hoek: [40, 100], straal: [7.2, 8.9] },
  { hoog: [11.1, 14.5], hoek: [110, 170], straal: [6.6, 8.2] },
  { hoog: [14.5, 18], hoek: [180, 245], straal: [5.5, 7.1] },
];
/** De leuning en de botsvlakken volgen dezelfde koorden. */
export const TRAPDELEN = 9;
const OPTREDE_M = 0.18;
export const treden = ({ hoog: [van, naar] }: Vlucht): number => Math.round((naar - van) / OPTREDE_M);
/** Zo ver ben je op de trap, van 0 tot 1. */
export function deelVan({ hoek: [van, tot] }: Vlucht, p: Punt): number {
  const midden = (van + tot) / 2;
  const graden = midden + ((((hoekVan(p) - midden) % 360) + 540) % 360) - 180;
  return Math.min(1, Math.max(0, (graden - van) / (tot - van)));
}
const HOOFD_M = 2;
/** Boven dit stuk van de trap zit een gat in de vloer; eerder zou je je hoofd stoten. */
export function gatBoven(nr: number): readonly [van: number, tot: number] {
  const { hoek: [van, tot], hoog: [laag, hoog] } = VLUCHTEN[nr]!;
  const deel = 1 - (hoog - RINGEN[nr]!.onder + HOOFD_M) / (hoog - laag);
  return [van + (tot - van) * deel, tot];
}

/** Rondje in graden als een reeks punten. */
export const boog = (van: number, tot: number, r: number, delen: number): Punt[] =>
  Array.from({ length: delen + 1 }, (_, i) => rond(van + ((tot - van) * i) / delen, r));
export const cirkel = (r: number, delen = 32): Punt[] => boog(0, 360, r, delen).slice(0, -1);
export const sector = (van: number, tot: number, [r0, r1]: readonly [number, number], delen = 12): Punt[] =>
  [...boog(van, tot, r0, delen), ...boog(tot, van, r1, delen)];

const tussen = (a: Punt, b: Punt, t: number): Punt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** Dwarslijn over de buitentrap: 0 is onderaan, 1 is bij de deur. */
export const traplijn = (t: number) => [tussen(TRAP.onder[0], TRAP.deur[0], t), tussen(TRAP.onder[1], TRAP.deur[1], t)] as const;
/** Hoe ver je op de buitentrap bent. De trap loopt taps toe, dus dit zoekt tussen welke dwarslijnen je staat. */
export function trapdeel([x, z]: Punt): number {
  let [laag, hoog] = [-0.2, 1.2];
  for (let i = 0; i < 14; i++) {
    const t = (laag + hoog) / 2;
    const [[ax, az], [bx, bz]] = traplijn(t);
    if ((bx - ax) * (z - az) - (bz - az) * (x - ax) < 0) laag = t;
    else hoog = t;
  }
  return (laag + hoog) / 2;
}
/** In de glazen pui is dit stuk open. */
export const DEUR = [0.27, 0.73] as const;
