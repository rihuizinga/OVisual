import { RAAM, type Raam } from '../typen';

interface Raammaat {
  /** Breedte van een vak en hoogte van een verdieping, in meters. */
  vak: readonly [breed: number, hoog: number];
  raam: readonly [breed: number, hoog: number];
  /** Van de vloer tot het raam. */
  borst: number;
}

const maat = (breed: number, hoog: number, raamBreed: number, raamHoog: number, borst: number): Raammaat =>
  ({ vak: [breed, hoog], raam: [raamBreed, raamHoog], borst });

/** Eén tabel voor het rekenwerk en voor de grafische kaart, zodat ze het altijd eens zijn over waar een raam zit. */
export const RAAMMAAT: Record<Raam, Raammaat> = {
  geen: maat(2, 1.8, 1.6, 1.05, 0.35),
  grachtenpand: maat(1.75, 3.2, 1.1, 1.95, 0.75),
  statig: maat(1.95, 3.5, 1.1, 2.15, 0.8),
  jarenDertig: maat(2.9, 3, 2, 1.5, 0.85),
  naoorlogs: maat(3, 2.8, 2.2, 1.45, 0.85),
  rijtjeshuis: maat(2.7, 2.75, 1.75, 1.35, 0.9),
  nieuwbouw: maat(2.7, 3, 1.3, 2.1, 0.35),
  stroken: maat(1.8, 3.5, 1.7, 1.75, 0.9),
  kantoor: maat(1.8, 3.5, 1.25, 2.2, 0.7),
  glasgevel: maat(1.5, 3.6, 1.42, 3, 0.35),
  kerk: maat(5, 60, 1.9, 7, 3),
  flat: maat(3.5, 2.85, 2.5, 1.55, 0.85),
  loods: maat(6, 5, 3.4, 0.9, 3.2),
  dakkapel: maat(2, 1.8, 1.6, 1.05, 0.35),
  // Eén venster midden in een topgevel, hoe breed die ook is.
  zolder: maat(100, 100, 0.85, 1.15, 0.4),
};

const getal = (waarde: number) => waarde.toFixed(3);
const keuze = (tekst: (maten: Raammaat) => string) =>
  (Object.keys(RAAMMAAT) as Raam[]).map((naam) => `if (r == ${RAAM[naam]}) return ${tekst(RAAMMAAT[naam])};`).join('\n    ');

/** Dezelfde tabel in de taal van de grafische kaart. */
export const RAAMMAAT_GLSL = `
  /** Vakbreedte, verdiepinghoogte, raambreedte en raamhoogte in meters. */
  vec4 raammaat(int r) {
    ${keuze(({ vak, raam }) => `vec4(${[...vak, ...raam].map(getal).join(', ')})`)}
    return vec4(2.0, 1.8, 1.6, 1.05);
  }
  float borstwering(int r) {
    ${keuze(({ borst }) => getal(borst))}
    return 0.35;
  }`;
