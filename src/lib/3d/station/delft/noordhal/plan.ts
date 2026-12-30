import type { Punt } from '../../../spoor/spoorpad';
import { HAL } from '../plan';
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
export const NOORDZUILEN: readonly Punt[] = [[-10.4, -75], [-6.2, -55.8]];
/** Winkels langs de noordhal: van en tot, en hoe diep. De AH zit het dichtst bij de grote hal, met Starbucks er direct naast. */
export const NOORDPANDEN = { starbucks: [-73.8, -61.8, 6], ah: [-61.5, -51.5, 6], doner: [-52.7, -45.3, 10] } as const;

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

const { ah, starbucks, doner } = NOORDPANDEN;

/**
 * Tussen de grote hal, de noordhal, de eerste zijgang en het glas staat een los blok met The Döner Company en de Kiosk: een eiland waar
 * je aan alle kanten omheen loopt. Dat zegt de eigenaar; de breedte van de gang langs het glas is geschat.
 */
export const EILAND = { oost: 14, gang: 3.3 } as const;
const hoekEiland: Punt = [EERSTE.zuid.gevel[0] - NAAR_BUITEN[0] * EILAND.gang, EERSTE.zuid.gevel[1] - NAAR_BUITEN[1] * EILAND.gang];
/** De gevel van de grote hal loopt hier door tot aan de schuine gevel. */
export const GLASGANG: readonly [Punt, Punt] = [HAL[4]!, SCHUIN[0]];
/** Hoe ver naar het oosten de wand van het eiland staat. */
const eilandV = (u: number) => EILAND.oost + ((hoekEiland[0] - EILAND.oost) * (u - zuid)) / (hoekEiland[1] - zuid);
/** Hier komt de noordwand bij het glas van de grote hal. */
export const GLAS_V = HAL[4]![0] + ((HAL[3]![0] - HAL[4]![0]) * (zuid - HAL[4]![1])) / (HAL[3]![1] - HAL[4]![1]);
/** De korte gang van de tweede deur van The Döner Company naar de grote hal, van west naar oost. */
export const DONERGANG = { van: 6.35, tot: 8.6 } as const;
/** Vanaf hier is de oostwand van de noordhal recht. */
const RECHT_U = -79;

/**
 * Alle stukken wand, steeds met de noordhal aan de linkerhand: vanaf de grote hal langs de oostkant, en dan de westkant.
 * Aan de noordkant is het glas.
 */
export const WANDEN = {
  eilandVoor: [[oost, zuid], [oost, doner[1]]],
  eiland: rondAf([[oost, doner[0]], EERSTE.zuid.mond, hoekEiland, [EILAND.oost, zuid]], KLEIN_R),
  tussen: rondAf([EERSTE.noord.gevel, EERSTE.noord.mond, TWEEDE.zuid.mond, TWEEDE.zuid.gevel], KLEIN_R),
  oostMidden: rondAf([TWEEDE.noord.gevel, TWEEDE.noord.mond, [oost, RECHT_U]], KLEIN_R),
  oostNoord: [[oost, RECHT_U], [oost, -84], [oost, -88], [oost, noord]],
  westNoord: [[west, noord], [west, -87.5], [west, -83], [west, starbucks[0]]],
  westMidden: [[west, starbucks[1]], [west, ah[0]]],
  westZuid: rondAf([[west, ah[1]], [west, knik], [engte, knik], [engte, zuid], [-20.2, zuid]], HOEK_R),
} satisfies Record<string, Punt[]>;

/** Rand van het plafond, van de grote hal rond en weer terug. */
export const RAND: readonly Punt[] = [
  [oost, zuid], [oost, noord], ...rondAf([[west, noord], [west, knik], [engte, knik], [engte, zuid]], HOEK_R),
];

/** Omtrek van de vloer met de twee zijgangen en de gang langs het glas; het eiland is een hap eruit. */
export const noordvloer = (): Punt[] => [
  [oost, VLOER_ZUID], ...WANDEN.eiland.slice(0, -1), [eilandV(VLOER_ZUID), VLOER_ZUID], ...GLASGANG, EERSTE.zuid.gevel,
  ...WANDEN.tussen, ...WANDEN.oostMidden,
  ...RAND.filter(([, u], i) => i > 0 && u < WANDEN.oostMidden.at(-1)![1] && i < RAND.length - 1),
  ...RAND.filter(([v, u]) => v < oost - 1 && u > WANDEN.oostMidden.at(-1)![1] && u < VLOER_ZUID), [engte, VLOER_ZUID],
];

/** Het vlakke plafond van de twee zijgangen; de eerste loopt door in de gang langs het glas. */
export const zijplafonds = (): Punt[][] => {
  const helft = WANDEN.tussen.length / 2;
  return [
    [...WANDEN.eiland.slice(1), [GLAS_V, zuid], ...GLASGANG, EERSTE.zuid.gevel, ...WANDEN.tussen.slice(0, helft)],
    [...WANDEN.tussen.slice(helft), ...WANDEN.oostMidden.slice(0, -1)],
  ];
};

const SCHUIN_M = 0.3;
/** De wanden staan schuin: onderaan steken ze verder de hal in. Naast deuren en winkels staan ze recht. */
export const leun = (lijn: readonly Punt[], deel = 1): Punt[] =>
  (lijn.length < 4 ? [...lijn] : schuif(lijn, (i) => SCHUIN_M * deel * Math.sin((Math.PI * i) / (lijn.length - 1))));
const VOET = {
  eiland: leun(WANDEN.eiland), tussen: leun(WANDEN.tussen), oostMidden: leun(WANDEN.oostMidden), oostNoord: leun(WANDEN.oostNoord),
  westNoord: leun(WANDEN.westNoord), westMidden: leun(WANDEN.westMidden), westZuid: leun(WANDEN.westZuid),
};

const diep = ([van, tot, d]: readonly [number, number, number]): Punt[] => [[west - d - 0.2, van], [west - d - 0.2, tot]];
/** Achterkant van The Döner Company. */
const DONER_ACHTER = oost + doner[2] + 0.2;

/** De delen van het gebouw waar je niet in kunt: alles behalve de hal, de noordhal en de winkels. */
export const KANTOORDELEN: readonly Punt[][] = [
  [
    [-27.2, 18], [-45, 25.5], [-49.4, 6.7], [-53.2, -9.9], [-35.6, -84.7], [-19.7, noord],
    ...VOET.westNoord, ...diep(starbucks), ...VOET.westMidden, ...diep(ah), ...VOET.westZuid, [-27.2, zuid],
  ],
  // Het eiland achter en naast de winkels; de Kiosk en de gang naar de tweede deur blijven vrij.
  [
    ...VOET.eiland, [DONERGANG.tot + 0.05, zuid], [DONERGANG.tot + 0.05, doner[1] + 0.1], [DONER_ACHTER, doner[1] + 0.1],
    [DONER_ACHTER, doner[0] - 0.2], [oost, doner[0] - 0.2],
  ],
  VOET.tussen,
  [...VOET.oostMidden, ...VOET.oostNoord, SCHUIN[1]],
];
