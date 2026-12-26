import type { Punt } from '../../../spoor/spoorpad';
import { bijGevel, GANG_NOORD, gangHart, NAAR_BUITEN, SCHUIN, ZIJGANGEN } from './deuren';

/**
 * Halve breedte van de gang en de zijgangen: een draaideur en een gewone deur passen er naast elkaar.
 * Geschat, want de kaart kent alleen het hart.
 */
export const GANG_HALF = 2.6;
const ZIJ_HALF = GANG_HALF;
/** Hier sluit de vloer aan op die van de hal, en hier beginnen de wanden: tussen de twee winkels. */
export const [VLOER_ZUID, WAND_ZUID] = [-46, -39.8];
export const GANG_HOOG = 3.4;

const links = (u: number): Punt => [gangHart(u) - GANG_HALF, u];
const rechts = (u: number): Punt => [gangHart(u) + GANG_HALF, u];

/** De vier hoeken van een zijgang: aan de zuidkant en aan de noordkant, bij de gang en bij de gevel. */
function zijgang(u: number) {
  const [nv, nu] = NAAR_BUITEN;
  const rand = (kant: 1 | -1) => {
    // Haaks op de zijgang; positief is de zuidkant.
    const [pv, pu] = [gangHart(u) - nu * kant * ZIJ_HALF, u + nv * kant * ZIJ_HALF];
    const [gv, gu] = bijGevel(u);
    const helling = gangHart(1) - gangHart(0);
    const weg = (gangHart(pu) + GANG_HALF - pv) / (nv - helling * nu);
    return { gang: [pv + nv * weg, pu + nu * weg] as Punt, gevel: [gv - nu * kant * ZIJ_HALF, gu + nv * kant * ZIJ_HALF] as Punt };
  };
  return { zuid: rand(1), noord: rand(-1) };
}
const [EERSTE, TWEEDE] = [zijgang(ZIJGANGEN[0]), zijgang(ZIJGANGEN[1])];

/** Omtrek van de gang met zijn twee zijgangen, vanaf `zuid`. */
export const gangvlak = (zuid: number): Punt[] => [
  links(zuid), links(GANG_NOORD), rechts(GANG_NOORD),
  TWEEDE.noord.gang, TWEEDE.noord.gevel, TWEEDE.zuid.gevel, TWEEDE.zuid.gang,
  EERSTE.noord.gang, EERSTE.noord.gevel, EERSTE.zuid.gevel, EERSTE.zuid.gang,
  rechts(zuid),
];

/** Lange wand aan de westkant, en de stukken wand aan de oostkant met de zijgangen ertussen. */
export const WANDEN = {
  west: [links(WAND_ZUID), links(GANG_NOORD)],
  oost: [
    [rechts(WAND_ZUID), EERSTE.zuid.gang, EERSTE.zuid.gevel],
    [EERSTE.noord.gevel, EERSTE.noord.gang, TWEEDE.zuid.gang, TWEEDE.zuid.gevel],
    [TWEEDE.noord.gevel, TWEEDE.noord.gang, rechts(GANG_NOORD)],
  ],
} satisfies { west: Punt[]; oost: Punt[][] };

/** De delen van het gebouw waar je niet in kunt: alles behalve de hal en de gang. */
export const KANTOORDELEN: readonly Punt[][] = [
  [[-27.2, 18], [-45, 25.5], [-49.4, 6.7], [-53.2, -9.9], [-35.6, -84.7], [-19.7, -91.2], links(GANG_NOORD), links(-46.2), [-27.2, -46.2]],
  [rechts(-46.2), EERSTE.zuid.gang, EERSTE.zuid.gevel, SCHUIN[0], [15.7, -46.2]],
  [EERSTE.noord.gang, EERSTE.noord.gevel, TWEEDE.zuid.gevel, TWEEDE.zuid.gang],
  [TWEEDE.noord.gang, TWEEDE.noord.gevel, SCHUIN[1], rechts(GANG_NOORD)],
];
