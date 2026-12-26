import { schrijf } from './letters';
import { DAKRAMEN, DELEN, HOEKEN, MEDAILLON, NAAM, NAMEN, PINAKELS } from './maten';
import type { Lokaal, Tekenblad } from './teken';

/** De naam van het restaurant in blauwe schrijfletters, aan de voorkant en aan de tuin. */
function tekenNamen(blad: Tekenblad) {
  const { streken, breed } = schrijf(NAAM);
  for (const { midden, plek, onder, maat, uit } of NAMEN) {
    // Wie voor het gebouw staat, leest van zuid naar noord; vanuit de tuin is het andersom.
    const punt = ([x, y]: readonly [number, number]) => [midden - uit * (x - breed / 2) * maat, onder + y * maat] as const;
    for (const { van, naar } of streken) {
      const [[a, b], [c, d]] = [punt(van), punt(naar)];
      const ver = Math.hypot(c - a, d - b) / (0.17 * maat);
      const [nu, ny] = [-(d - b) / ver, (c - a) / ver];
      // Iets langer dan de streek zelf, zodat er in een bocht geen kier zit.
      const [lu, ly] = [ny * 0.5, -nu * 0.5];
      const hoek = (langs: number, y: number, kant: number, eind: number): Lokaal =>
        [langs + nu * kant + lu * eind, plek, y + ny * kant + ly * eind];
      blad.vlak([hoek(a, b, -1, -1), hoek(c, d, -1, 1), hoek(c, d, 1, 1), hoek(a, b, 1, -1)], 'blauw', [0, uit, 0]);
    }
  }
}

/** Dakramen in de leien aan de zuidkant. */
function tekenDakramen(blad: Tekenblad) {
  for (const { deel, midden } of DAKRAMEN) {
    const { u, goot, leien, inspring } = DELEN[deel];
    for (const v of midden) {
      const punt = (langs: number, deelHoog: number, boven: number): Lokaal =>
        [u[1] + 0.35 - (inspring + 0.35) * deelHoog + boven, langs, goot + (leien - goot) * deelHoog + boven * 0.4];
      const vlak = (half: number, boven: number, [laag, hoog]: readonly [number, number]) =>
        [punt(v - half, laag, boven), punt(v + half, laag, boven), punt(v + half, hoog, boven), punt(v - half, hoog, boven)] as const;
      blad.vlak(vlak(0.42, 0.05, [0.42, 0.65]), 'zink', [1, 0, 0.4]);
      const midden = [0.75, 0] as const;
      blad.vlak(vlak(0.33, 0.08, [0.45, 0.62]), 'glas', [1, 0, 0.4], [midden, midden, midden, midden]);
    }
  }
}

/** De vier zijden van een punt: twee hoeken en waar de zijde heen kijkt. */
const ZIJDEN = [
  [[-1, 1], [1, 1], [0, 1]], [[1, 1], [1, -1], [1, 0]], [[1, -1], [-1, -1], [0, -1]], [[-1, -1], [-1, 1], [-1, 0]],
] as const;

/** Stenen zuiltjes met een punt op de schouders en de top van de voorgevel. */
function tekenPinakels(blad: Tekenblad) {
  for (const { u, v, y, hoog, half } of PINAKELS) {
    const schouder = y + hoog * 0.45;
    blad.doos([u - half, u + half], [v - half, v + half], [y - 0.1, schouder], 'steen');
    blad.doos([u - half * 1.4, u + half * 1.4], [v - half * 1.4, v + half * 1.4], [schouder, schouder + 0.1], 'steen', true);
    const top: Lokaal = [u, v, y + hoog];
    for (const [a, b, naar] of ZIJDEN) {
      const voet = ([i, j]: readonly [number, number]): Lokaal => [u + i * half, v + j * half, schouder + 0.1];
      blad.vlak([voet(a), voet(b), top, top], 'steen', [naar[0], naar[1], 0.3]);
    }
  }
}

/** Blokken natuursteen op de hoeken, om en om lang en kort. */
function tekenHoekblokken(blad: Tekenblad) {
  for (const { u, v, uitU, uitV, tot } of HOEKEN) {
    const [gu, gv] = [u + uitU * 0.04, v + uitV * 0.04];
    for (let y = 0.8, i = 0; y + 0.45 < tot; y += 0.475, i++) {
      const [langs, dwars] = i % 2 ? [0.62, 0.36] : [0.36, 0.62];
      const [eu, ev] = [gu - uitU * langs, gv - uitV * dwars];
      blad.vlak([[gu, gv, y], [eu, gv, y], [eu, gv, y + 0.44], [gu, gv, y + 0.44]], 'steen', [0, uitV, 0]);
      blad.vlak([[gu, gv, y], [gu, ev, y], [gu, ev, y + 0.44], [gu, gv, y + 0.44]], 'steen', [uitU, 0, 0]);
    }
  }
}

/** Rond stenen schild boven in de topgevel, met een kleinere schijf erop. */
function tekenMedaillon(blad: Tekenblad) {
  const { u, v, y, straal } = MEDAILLON;
  for (const [maat, voor, stof] of [[straal, 0, 'steen'], [straal * 0.68, 0.03, 'baksteen'], [straal * 0.4, 0.06, 'steen']] as const) {
    const punt = (i: number): Lokaal => [u + Math.cos((i * Math.PI) / 6) * maat, v + voor, y + Math.sin((i * Math.PI) / 6) * maat];
    for (let i = 0; i < 12; i++) blad.vlak([[u, v + voor, y], punt(i), punt(i + 1), [u, v + voor, y]], stof, [0, 1, 0]);
  }
}

export function tekenVersiering(blad: Tekenblad) {
  tekenHoekblokken(blad);
  tekenMedaillon(blad);
  tekenNamen(blad);
  tekenDakramen(blad);
  tekenPinakels(blad);
}
