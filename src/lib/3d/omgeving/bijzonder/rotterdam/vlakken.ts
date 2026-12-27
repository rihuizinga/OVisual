import type { Plek3 } from '../../pand/bouwer';
import type { Metselaar } from '../markt/vorm/metselaar';
import type { Punt2, Verf } from '../markt/vorm/typen';
import type { Helling } from './maten';

/** Op welke kant je kijkt: van boven op het dak, of van onderen tegen het plafond. */
export type Kant = 'boven' | 'onder';

/** Bol stuk dak met de hoeken `[x, z]`, op de hoogte van een vlak. */
export function dek(m: Metselaar, hoeken: readonly Punt2[], hoogte: Helling, verf: Verf, kant: Kant = 'boven') {
  const oppervlak = hoeken.reduce((som, [x, z], i) => {
    const [ax, az] = hoeken[(i + 1) % hoeken.length]!;
    return som + x * az - ax * z;
  }, 0);
  const punten = hoeken.map(([x, z]): Plek3 => [x, hoogte(x, z), z]);
  m.vlak((oppervlak < 0) === (kant === 'boven') ? punten : punten.reverse(), verf);
}

/** Rechtopstaande wand van a naar b; van buiten gezien ligt a links. */
export function schot(m: Metselaar, [a, b]: readonly [Punt2, Punt2], onder: Helling, boven: Helling, verf: Verf) {
  m.vlak([[a[0], onder(...a), a[1]], [b[0], onder(...b), b[1]], [b[0], boven(...b), b[1]], [a[0], boven(...a), a[1]]], verf);
}

export const plat = (y: number): Helling => () => y;
export const lager = (vlak: Helling, meter: number): Helling => (x, z) => vlak(x, z) - meter;
export const tussen = (a: Punt2, b: Punt2, deel: number): Punt2 => [a[0] + (b[0] - a[0]) * deel, a[1] + (b[1] - a[1]) * deel];

/** Stijl op een gevel van a naar b: hij steekt `diep` naar buiten en loopt van `onder` tot `boven`. */
export function stijl(m: Metselaar, [a, b]: readonly [Punt2, Punt2], deel: number, onder: Helling, boven: Helling, verf: Verf) {
  const [half, diep, lang] = [0.11, 0.38, Math.hypot(b[0] - a[0], b[1] - a[1])];
  const [tx, tz] = [(b[0] - a[0]) / lang, (b[1] - a[1]) / lang];
  const [x, z] = tussen(a, b, deel);
  const punt = (langs: number, uit: number): Punt2 => [x + tx * langs - tz * uit, z + tz * langs + tx * uit];
  const [links, linksvoor, rechtsvoor, rechts] = [punt(-half, 0), punt(-half, diep), punt(half, diep), punt(half, 0)];
  for (const zijde of [[links, linksvoor], [linksvoor, rechtsvoor], [rechtsvoor, rechts]] as const) schot(m, zijde, onder, boven, verf);
}

/** Smalle strook op een dakvlak, zoals een goot. */
export function strook(m: Metselaar, [a, b]: readonly [Punt2, Punt2], breed: number, hoogte: Helling, verf: Verf) {
  const lang = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [x, z] = [-((b[1] - a[1]) / lang) * breed * 0.5, ((b[0] - a[0]) / lang) * breed * 0.5];
  dek(m, [[a[0] + x, a[1] + z], [b[0] + x, b[1] + z], [b[0] - x, b[1] - z], [a[0] - x, a[1] - z]], hoogte, verf);
}
