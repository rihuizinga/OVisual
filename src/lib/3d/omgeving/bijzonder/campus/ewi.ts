import type { Punt } from '../../../spoor/spoorpad';
import type { Maaksel, Verf } from './maaksel';
import { EWI } from './maten';

const ROOD: Verf = { kleur: '#d8392b' };
const BLAUW: Verf = { kleur: '#587690' };
const DONKER: Verf = { kleur: '#23282e' };
const GLAS: Verf = { kleur: '#3d6a96', soort: 'ewi' };
/** Breedte van een raam en hoogte van een verdieping. */
const RAAM = [1.85, 3.44] as const;
/** Zo ver ligt de donkere laag onder het dak terug. */
const TERUG_M = 1.4;

type Schijf = readonly [Punt, Punt, Punt, Punt];
const tussen = (a: Punt, b: Punt, t: number): Punt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const lengte = (a: Punt, b: Punt) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Dezelfde schijf, rondom zoveel meter kleiner. */
function kleiner([nw, no, zo, zw]: Schijf, m: number): Schijf {
  const [breed, lang] = [m / lengte(nw, no), m / lengte(nw, zw)];
  const hoek = (u: number, v: number) => tussen(tussen(nw, no, u), tussen(zw, zo, u), v);
  return [hoek(breed, lang), hoek(1 - breed, lang), hoek(1 - breed, 1 - lang), hoek(breed, 1 - lang)];
}

/** Dichte gekleurde koppen naar het noorden en zuiden, glas naar het oosten en westen. */
function schijf(maak: Maaksel, vorm: Schijf, kop: Verf) {
  const { kantoren, terug, top } = EWI;
  const muren = ([nw, no, zo, zw]: Schijf, hoogte: readonly [number, number], einde: Verf, zijde: Verf) => {
    maak.muur(no, nw, hoogte, einde);
    maak.muur(zw, zo, hoogte, einde);
    maak.muur(zo, no, hoogte, zijde, RAAM);
    maak.muur(nw, zw, hoogte, zijde, RAAM);
  };
  muren(vorm, [0, kantoren], kop, GLAS);
  maak.dek(vorm, () => kantoren, DONKER);
  muren(kleiner(vorm, TERUG_M), [kantoren, terug], DONKER, DONKER);
  muren(vorm, [terug, top], kop, kop);
  maak.dek(vorm, () => top, DONKER);
  maak.dek(vorm.toReversed(), () => terug, DONKER);
}

/** Grote klok op een kopgevel, een handbreed ervoor. */
function klok(maak: Maaksel, a: Punt, b: Punt) {
  const lang = lengte(a, b);
  const buiten = [-(b[1] - a[1]) / lang, (b[0] - a[0]) / lang] as const;
  const [half, y] = [3.1 / lang, EWI.kantoren - 5.5];
  const punt = (t: number, hoog: number) => {
    const [x, z] = tussen(a, b, 0.5 + t);
    return [x + buiten[0] * 0.12, y + hoog, z + buiten[1] * 0.12] as const;
  };
  maak.vlak([punt(-half, -3.1), punt(half, -3.1), punt(half, 3.1), punt(-half, 3.1)], { ...BLAUW, soort: 'klok', gloed: 0.25 }, [2, 2]);
}

/** De hoogbouw van EWI, met de schotel van de radar op het dak. */
export function bouwEwi(maak: Maaksel) {
  // Een halve meter ruimer dan de vorm van het Kadaster, zodat die er niet doorheen steekt.
  const [rood, blauw] = [kleiner(EWI.rood, -0.3), kleiner(EWI.blauw, -0.3)];
  schijf(maak, rood, ROOD);
  schijf(maak, blauw, BLAUW);
  klok(maak, blauw[1], blauw[0]);
  klok(maak, blauw[3], blauw[2]);
  const midden = tussen(blauw[0], blauw[2], 0.42);
  maak.kegel(midden, [EWI.top, 0.7], [EWI.top + 3.2, 0.6], 8, { kleur: '#c9ccc8' });
  maak.kegel(midden, [EWI.top + 3.2, 1.4], [EWI.top + 4.6, 2.3], 14, { kleur: '#dcdcd4' });
  maak.kegel(midden, [EWI.top + 4.6, 2.3], [EWI.top + 5.6, 0.1], 14, { kleur: '#dcdcd4' });
}

/** Waar de letters staan: bovenaan de oostkant, met hun voet onder de donkere laag. */
export function letterplek() {
  const [, no, zo] = kleiner(EWI.blauw, -0.75);
  const lang = lengte(zo, no);
  return { a: tussen(zo, no, 30 / lang), b: tussen(zo, no, 52 / lang), onder: EWI.kantoren - 0.4, boven: EWI.kantoren + 8.4 };
}
