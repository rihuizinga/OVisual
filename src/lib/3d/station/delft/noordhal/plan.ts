import type { Punt } from '../../../spoor/spoorpad';
import { bijGevel, GANG_NOORD, NAAR_BUITEN, SCHUIN, ZIJGANGEN } from '../ingang/deuren';

/**
 * De lage hal achter de noordingang, aan de kant van het Huis van Delft. De loop komt van de voetpaden op de kaart, de plek van
 * Starbucks van NS, en dat er zuilen, ronde mozaïekwanden en winkels zijn van een foto van de eigenaar. De maten zijn geschat.
 */
export const NOORDHAL = { west: -16.5, oost: -1.4, engte: -9.6, knik: -50, noord: GANG_NOORD, zuid: -39.8 } as const;
/** Hier sluit de vloer aan op die van de grote hal. */
export const VLOER_ZUID = -46;
/** Onderkant van de latten; de witte bocht langs de wanden begint lager. */
export const [NOORDHAL_Y, BOCHT_Y, BOCHT_M] = [4.5, 3.5, 0.9];
/** Halve breedte van een zijgang: een draaideur en een gewone deur passen er naast elkaar. */
export const ZIJ_HALF = 2.6;
/** De zijgangen zijn vlak; de wanden lopen iets hoger door, achter de bocht en tot de houten wand van de grote hal. */
export const [ZIJ_HOOG, WAND_HOOG] = [BOCHT_Y, 3.7];
export const NOORDZUILEN: readonly Punt[] = [[-10.4, -75], [-4.5, -63.1]];
/** Winkels langs de noordhal: van en tot, en hoe diep. */
export const NOORDPANDEN = { starbucks: [-79, -67, 6], ah: [-63.5, -53.5, 6], grill: [-81.1, -74.1, 4.2] } as const;

const { west, oost, engte, knik, noord, zuid } = NOORDHAL;
const [HOEK_R, KLEIN_R, STAPPEN] = [1.5, 0.8, 6];

/** Maakt van scherpe hoeken ronde bochten. */
export function rondAf(hoeken: readonly Punt[], straal: number): Punt[] {
  return hoeken.flatMap((hoek, i) => {
    const [a, b] = [hoeken[i - 1], hoeken[i + 1]];
    if (!a || !b) return [hoek];
    const naar = ([v, u]: Punt): Punt => {
      const ver = Math.hypot(v - hoek[0], u - hoek[1]);
      const r = Math.min(straal, ver * 0.45);
      return [hoek[0] + ((v - hoek[0]) / ver) * r, hoek[1] + ((u - hoek[1]) / ver) * r];
    };
    const [van, tot] = [naar(a), naar(b)];
    return Array.from({ length: STAPPEN + 1 }, (_, k): Punt => {
      const t = k / STAPPEN;
      const [p, q, r] = [(1 - t) ** 2, 2 * t * (1 - t), t ** 2];
      return [van[0] * p + hoek[0] * q + tot[0] * r, van[1] * p + hoek[1] * q + tot[1] * r];
    });
  });
}

/** Schuift een lijn opzij, naar links van de looprichting. */
export function schuif(lijn: readonly Punt[], ver: (i: number) => number): Punt[] {
  return lijn.map(([v, u], i) => {
    const [a, b] = [lijn[Math.max(0, i - 1)]!, lijn[Math.min(lijn.length - 1, i + 1)]!];
    const lang = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [v + ((b[1] - a[1]) / lang) * ver(i), u - ((b[0] - a[0]) / lang) * ver(i)];
  });
}

/** De vier hoeken van een zijgang: aan de zuidkant en aan de noordkant, bij de noordhal en bij de gevel. */
function zijgang(begin: number) {
  const [nv, nu] = NAAR_BUITEN;
  const [gv, gu] = bijGevel(begin);
  const rand = (kant: 1 | -1) => {
    const gevel: Punt = [gv - nu * kant * ZIJ_HALF, gu + nv * kant * ZIJ_HALF];
    const weg = (oost - gevel[0]) / nv;
    return { gevel, mond: [oost, gevel[1] + nu * weg] as Punt };
  };
  return { zuid: rand(1), noord: rand(-1) };
}
const [EERSTE, TWEEDE] = [zijgang(ZIJGANGEN[0]), zijgang(ZIJGANGEN[1])];

const { ah, starbucks, grill } = NOORDPANDEN;

/**
 * Alle stukken wand, steeds met de noordhal aan de linkerhand: vanaf de grote hal langs de oostkant, en dan de westkant.
 * Aan de noordkant is het glas.
 */
export const WANDEN = {
  oostZuid: rondAf([[oost, zuid], EERSTE.zuid.mond, EERSTE.zuid.gevel], KLEIN_R),
  tussen: rondAf([EERSTE.noord.gevel, EERSTE.noord.mond, TWEEDE.zuid.mond, TWEEDE.zuid.gevel], KLEIN_R),
  oostMidden: rondAf([TWEEDE.noord.gevel, TWEEDE.noord.mond, [oost, grill[1]]], KLEIN_R),
  oostNoord: [[oost, grill[0]], [oost, -84], [oost, -88], [oost, noord]],
  westNoord: [[west, noord], [west, -87.5], [west, -83], [west, starbucks[0]]],
  westMidden: [[west, starbucks[1]], [west, ah[0]]],
  westZuid: rondAf([[west, ah[1]], [west, knik], [engte, knik], [engte, zuid], [-20.2, zuid]], HOEK_R),
} satisfies Record<string, Punt[]>;

/** Rand van het plafond, van de grote hal rond en weer terug. */
export const RAND: readonly Punt[] = [
  [oost, zuid], [oost, noord], ...rondAf([[west, noord], [west, knik], [engte, knik], [engte, zuid]], HOEK_R),
];

/** Omtrek van de vloer met de twee zijgangen. */
export const noordvloer = (): Punt[] => [
  [oost, VLOER_ZUID], ...WANDEN.oostZuid.slice(1), ...WANDEN.tussen, ...WANDEN.oostMidden,
  ...RAND.filter(([, u], i) => i > 0 && u < WANDEN.oostMidden.at(-1)![1] && i < RAND.length - 1),
  ...RAND.filter(([v, u]) => v < oost - 1 && u > WANDEN.oostMidden.at(-1)![1] && u < VLOER_ZUID), [engte, VLOER_ZUID],
];

/** Het vlakke plafond van de twee zijgangen. */
export const zijplafonds = (): Punt[][] => {
  const helft = WANDEN.tussen.length / 2;
  return [
    [...WANDEN.oostZuid.slice(1), ...WANDEN.tussen.slice(0, helft)],
    [...WANDEN.tussen.slice(helft), ...WANDEN.oostMidden.slice(0, -1)],
  ];
};

const SCHUIN_M = 0.3;
/** De wanden staan schuin: onderaan steken ze verder de hal in. Naast deuren en winkels staan ze recht. */
export const leun = (lijn: readonly Punt[], deel = 1): Punt[] =>
  (lijn.length < 4 ? [...lijn] : schuif(lijn, (i) => SCHUIN_M * deel * Math.sin((Math.PI * i) / (lijn.length - 1))));
const VOET = {
  oostZuid: leun(WANDEN.oostZuid), tussen: leun(WANDEN.tussen), oostMidden: leun(WANDEN.oostMidden), oostNoord: leun(WANDEN.oostNoord),
  westNoord: leun(WANDEN.westNoord), westMidden: leun(WANDEN.westMidden), westZuid: leun(WANDEN.westZuid),
};

const diep = (kant: number, [van, tot, d]: readonly [number, number, number], om = false): Punt[] => {
  const v = kant + (kant === west ? -1 : 1) * (d + 0.2);
  const hoeken: Punt[] = [[v, van], [v, tot]];
  return om ? hoeken.toReversed() : hoeken;
};

/** De delen van het gebouw waar je niet in kunt: alles behalve de hal, de noordhal en de winkels. */
export const KANTOORDELEN: readonly Punt[][] = [
  [
    [-27.2, 18], [-45, 25.5], [-49.4, 6.7], [-53.2, -9.9], [-35.6, -84.7], [-19.7, noord],
    ...VOET.westNoord, ...diep(west, starbucks), ...VOET.westMidden, ...diep(west, ah), ...VOET.westZuid, [-27.2, zuid],
  ],
  [[oost, -46.2], ...VOET.oostZuid.slice(1), SCHUIN[0], [15.7, -46.2]],
  VOET.tussen,
  [...VOET.oostMidden, ...diep(oost, grill, true), ...VOET.oostNoord, SCHUIN[1]],
];
