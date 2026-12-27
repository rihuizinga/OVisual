import { klem, kortsteDraai } from '@/lib/rekenen/getal';
import type { Toeval } from '@/lib/rekenen/toeval';
import type { Houding, Plaats } from '../../wereld/typen';
import type { Hondmaat } from './rassen';

/** De lijn is zo lang; dichter dan dit loopt de hond zijn baasje niet voor de voeten. */
export const [LIJN_M, NAAST_M] = [1.5, 0.42];
/** Lopend: rechts naast het baasje, iets voor. Stil: dichterbij. */
const [OPZIJ_M, VOOR_M] = [0.62, 0.35];
const [DRAAIT, TREKT, HARDST_MS] = [5.5, 2.2, 4.5];
/** Na zoveel tellen stilstaan gaat een hond zitten, tenzij er iets te ruiken is. */
const ZIT_NA_S = 2.2;
/** Onder deze snelheid staat een hond stil. */
const STIL_MS = 0.08;

export interface Hondengang extends Plaats {
  hoek: number;
  snelheid: number;
  /** Waar in zijn pas, hoe lang die is in meters, en hoe hoog de poten gaan. */
  fase: number;
  pas: number;
  til: number;
  /** Van 0 tot 1. */
  zit: number;
  snuffel: number;
  kijkt: number;
  kwispelt: number;
  stil: number;
  /** Tellen tot hij iets anders wil, en of hij nu snuffelt. */
  nog: number;
  ruikt: boolean;
  /** Tellen dat hij nog blaft; zolang gaat zijn kop op en neer. */
  blaft: number;
  nieuw: boolean;
}

export const maakHondengang = (): Hondengang => ({
  x: 0, y: 0, z: 0, hoek: 0, snelheid: 0, fase: 0, pas: 0, til: 0,
  zit: 0, snuffel: 0, kijkt: 0, kwispelt: 0.2, stil: 0, nog: 3, ruikt: false, blaft: 0, nieuw: true,
});

const naar = (nu: number, doel: number, tempo: number, sec: number) => nu + (doel - nu) * (1 - Math.exp(-tempo * sec));

function kiesZin(h: Hondengang, loopt: boolean, sec: number, toeval: Toeval) {
  if ((h.nog -= sec) > 0) return;
  h.ruikt = !h.ruikt && toeval() < (loopt ? 0.35 : 0.45);
  h.nog = h.ruikt ? 1.5 + toeval() * 3 : 4 + toeval() * 9;
}

/** Waar de hond heen wil: naast zijn baasje, of achter hem als daar geen plaats is. */
function plekNaast({ x, y, z, hoek }: Houding, loopt: boolean, vrij: (plek: Plaats) => boolean): Plaats {
  const [vx, vz] = [Math.sin(hoek), -Math.cos(hoek)];
  const voor = loopt ? VOOR_M : 0.2;
  const naast = { x: x - vz * OPZIJ_M + vx * voor, y, z: z + vx * OPZIJ_M + vz * voor };
  return vrij(naast) ? naast : { x: x - vx * 0.8, y, z: z - vz * 0.8 };
}

function loop(h: Hondengang, baas: Houding, doel: Plaats, sec: number) {
  const [dx, dz] = [doel.x - h.x, doel.z - h.z];
  const trekt = h.ruikt ? 0.5 : TREKT;
  const mee = h.ruikt ? 0.55 : 1;
  const [wx, wz] = [
    Math.sin(baas.hoek) * baas.snelheid * mee + dx * trekt,
    -Math.cos(baas.hoek) * baas.snelheid * mee + dz * trekt,
  ];
  const wil = Math.hypot(wx, wz);
  const rustig = baas.snelheid < STIL_MS && Math.hypot(dx, dz) < 0.3;
  const draai = rustig ? 0 : kortsteDraai(Math.atan2(wx, -wz) - h.hoek);
  h.hoek += klem(draai, -DRAAIT * sec, DRAAIT * sec);
  const hard = rustig ? 0 : Math.min(HARDST_MS, wil) * Math.max(0, Math.cos(draai));
  h.snelheid = naar(h.snelheid, hard, 7, sec);
  if (h.snelheid < STIL_MS) h.snelheid = 0;
  h.x += Math.sin(h.hoek) * h.snelheid * sec;
  h.z -= Math.cos(h.hoek) * h.snelheid * sec;
}

/** De lijn houdt hem tegen, en hij staat nooit in zijn baasje. */
function aanDeLijn(h: Hondengang, { x, z }: Plaats) {
  const ver = Math.hypot(h.x - x, h.z - z) || 0.01;
  const goed = klem(ver, NAAST_M, LIJN_M);
  h.x = x + ((h.x - x) / ver) * goed;
  h.z = z + ((h.z - z) / ver) * goed;
}

function zetNeer(h: Hondengang, doel: Plaats, hoek: number) {
  Object.assign(h, { ...doel, hoek, snelheid: 0, pas: 0, til: 0, zit: 0, snuffel: 0, stil: 0, nieuw: false });
}

/** Eén stapje: de hond loopt met zijn baasje mee, blijft af en toe hangen om te snuffelen, en gaat zitten als het lang duurt. */
export function volgHond(
  h: Hondengang, baas: Houding, sec: number, { hoog }: Hondmaat, toeval: Toeval, vrij: (plek: Plaats) => boolean = () => true,
) {
  const loopt = baas.snelheid > STIL_MS;
  const doel = plekNaast(baas, loopt, vrij);
  if (h.nieuw || Math.hypot(h.x - baas.x, h.z - baas.z) > LIJN_M * 3) return zetNeer(h, doel, baas.hoek);
  kiesZin(h, loopt, sec, toeval);
  const [vx, vz] = [h.x, h.z];
  if (h.zit < 0.3) loop(h, baas, doel, sec);
  else h.snelheid = 0;
  if (loopt || h.snelheid > 0) aanDeLijn(h, baas);
  h.y = naar(h.y, baas.y, 12, sec);
  const weg = Math.hypot(h.x - vx, h.z - vz);
  const echt = sec > 0 ? weg / sec : 0;
  // Een kleine hond neemt korte pasjes, en wie langzaam loopt ook.
  const pas = hoog * 1.9 * Math.min(1, Math.sqrt(echt / (hoog * 3.4 + 0.2)));
  h.pas = echt > STIL_MS ? naar(h.pas, pas, 9, sec) : naar(h.pas, 0, 9, sec);
  h.til = naar(h.til, echt > STIL_MS ? hoog * 0.17 : 0, 9, sec);
  if (echt > STIL_MS) h.fase = (h.fase + Math.min(0.2, weg / Math.max(hoog * 0.35, h.pas))) % 1;
  h.stil = loopt || h.snelheid > 0 ? 0 : h.stil + sec;
  h.zit = klem(h.zit + (h.stil > ZIT_NA_S && !h.ruikt ? sec : -sec) / 0.6, 0, 1);
  h.blaft = Math.max(0, h.blaft - sec);
  if (h.blaft > 0) h.snuffel = -0.22 * Math.abs(Math.sin(h.blaft * 9));
  else h.snuffel = naar(h.snuffel, h.ruikt && h.zit < 0.1 ? 1 : 0, 5, sec);
  h.kijkt = naar(h.kijkt, h.zit > 0.5 ? Math.sin(h.stil * 0.7 + h.pas) * 0.7 : 0, 3, sec);
  h.kwispelt = naar(h.kwispelt, h.zit > 0.5 ? 0.12 : h.ruikt ? 0.45 : 0.28, 2, sec);
}
