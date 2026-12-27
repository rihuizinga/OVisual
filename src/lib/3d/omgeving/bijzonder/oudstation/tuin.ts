import type { Coordinaat } from '@/services/ov/types';
import { oppervlak } from '@/lib/wegen/grenzen';
import type { Punt } from '../../../spoor/spoorpad';
import { ligtIn, maakProjectie } from '../../../spoor/wereld';
import type { Hindernis, Zitplek } from '../../../wereld/typen';
import { naasteRand } from '../../spullen/naasteRand';
import type { Gronddeel } from '../../straat/typen';
import type { Beplanting } from '../stationsplein/planten';
import { ligtOp } from '../../straat/kaart/zoekGrond';
import { AANBOUW, DWARS, HOEK, LANGS, LUIFEL, TREDEN } from './maten';

/** Alle plekken hieronder in meters vanaf de noordwesthoek van het oude station, naar het oosten en het zuiden. */
const OMTREK: readonly Punt[] = [[-28, 14], [-20, 6], [0, 1], [6, 21], [20, 88], [-18, 90], [-27, 52]];
/**
 * Banken volgens de BGT; het zijn houten zitranden op de rand van een plantvak. Eén bank laten we weg, op [-15.5, 11.7]: die kijkt uit op
 * de stoep, ruim een meter lager.
 */
export const ZITRANDEN: readonly Punt[] = [
  [1.5, 54.3], [-7.3, 48.5], [-13.1, 19.1], [-3.8, 68.4], [-6.9, 73], [-4.6, 56.7], [-0.7, 56.9], [-9.1, 34.4], [-3.5, 49.9], [0.4, 73.4],
  [-6.5, 30.7], [-7.1, 18.4],
];
/** Lijn van de pergola langs de straat: hij knikt bij het vijfde spant. Plek en maat komen van de luchtfoto. */
export const PERGOLA = { punten: [[-26.6, 24.1], [-24.2, 46.9], [-14.2, 84.5]], spanten: [5, 7], breed: 5, hoog: 3.4 } as const;
/** Van meters langs en voor het gebouw naar de kaart. */
export const langsGebouw = ([hx, hz]: Punt, u: number, v: number): Punt =>
  [hx + u * LANGS[0] + v * DWARS[0], hz + u * LANGS[1] + v * DWARS[1]];
/** Parasols op het terras achter het gebouw, strak naast elkaar tegen de luifel; de plek komt van de luchtfoto. */
export const PARASOLS: readonly Punt[] = [31.5, 35.7, 39.9, 44.1].map((u) => langsGebouw([0, 0], u, -7.7));
/** Tafels naast een parasol: half zo ver langs het gebouw. */
export const TAFEL_M = 1.15;

/** Zo ver ligt de tuin boven de straat: 1,1 meter aan de voorkant (AHN). De loopvloer gaat mee, zie `opgang.ts`. */
export const TUIN_HOOG_M: number = 1.1;
/** Hoogten boven het pad. De rand is gemeten (AHN), koepel en grond zijn geschat. */
export const TUINHOOGTE = { rand: 0.42, grond: 0.34, koepel: 0.55 } as const;
/** Bovenkant van het hout op een zitrand. */
export const ZITHOOGTE_M = TUINHOOGTE.rand + 0.08;
/** Roestbruine en strokleurige siergrassen met een enkele groene pol ertussen, het dichtst langs de randen. */
export const TUINPLANTEN: Beplanting = {
  perM2: 4, hoger: 1.35, breder: 1.25, rand: 1.6,
  winter: ['#a8956a', '#9c8656', '#8d7345', '#70492f', '#5f3d29', '#6e5a3c', '#7d6a48', '#80603f', '#4d5a30'],
};

export interface Tuin {
  /** Noordwesthoek van het gebouw. */
  hoek: Punt;
  /** Plantvakken met gaten voor de lichtkoepels. */
  bedden: Punt[][][];
  koepels: Punt[][][];
  /** Grindpaden, en het natuursteen langs het gebouw. */
  grind: Gronddeel[];
  natuursteen: Gronddeel[];
  inTuin: (plek: Punt) => boolean;
}

/** De verhoogde tuin achter het oude station, uit de vormen van de grondkaart. Null op elke andere plek. */
export function kiesTuin(delen: readonly Gronddeel[], kaartmidden: Coordinaat): Tuin | null {
  const hoek = maakProjectie(kaartmidden)([HOEK.lat, HOEK.lng]) as Punt;
  const omtrek = OMTREK.map(([x, z]): Punt => [x + hoek[0], z + hoek[1]]);
  const inTuin = (plek: Punt) => ligtIn(plek, omtrek);
  const van = (soort: Gronddeel['soort'], [min, max]: readonly [number, number]) => delen.filter((deel) => {
    const rand = deel.ringen[0];
    if (!rand || deel.soort !== soort || deel.peil !== 'hoog') return false;
    const maat = Math.abs(oppervlak(rand));
    const midden = rand.reduce(([a, b], [x, z]): Punt => [a + x / rand.length, b + z / rand.length], [0, 0]);
    // De strook langs het kantoor aan de overkant heeft haar midden hier, maar geen enkele hoek.
    return maat > min && maat < max && inTuin(midden) && rand.some(inTuin);
  });
  const vormen = (gekozen: readonly Gronddeel[]) => gekozen.map(({ ringen }) => ringen);
  const bedden = vormen(van('beplanting', [20, 1000]));
  if (!bedden.length) return null;
  const [grind, natuursteen] = [van('grind', [20, 2000]), van('natuursteen', [20, 1000])];
  return { hoek, bedden, koepels: vormen(van('asfalt', [2, 5])), grind, natuursteen, inTuin };
}

export interface Spant { buiten: Punt; binnen: Punt }

/** De portalen van de pergola, van noord naar zuid. */
export function spanten([hx, hz]: Punt): Spant[] {
  const [a, b, c] = PERGOLA.punten;
  const op = (van: readonly [number, number], naar: readonly [number, number], deel: number): Spant => {
    const [dx, dz] = [naar[0] - van[0], naar[1] - van[1]];
    const ver = Math.hypot(dx, dz) / PERGOLA.breed;
    const [x, z] = [hx + van[0] + dx * deel, hz + van[1] + dz * deel];
    return { buiten: [x, z], binnen: [x + dz / ver, z - dx / ver] };
  };
  const [eerst, daarna] = PERGOLA.spanten;
  return [
    ...Array.from({ length: eerst }, (_, i) => op(a, b, i / (eerst - 1))),
    ...Array.from({ length: daarna }, (_, i) => op(b, c, (i + 1) / daarna)),
  ];
}

/** De twee tafels bij een parasol. */
export const tafels = ([hx, hz]: Punt, [x, z]: Punt): Punt[] =>
  [-TAFEL_M, TAFEL_M].map((ver) => [hx + x + LANGS[0] * ver, hz + z + LANGS[1] * ver]);

/** Twee plaatsen op elke houten zitrand, met je rug naar de planten. */
export function tuinzitjes({ hoek: [hx, hz], bedden }: Tuin): Zitplek[] {
  return ZITRANDEN.flatMap(([x, z], nummer) => {
    const midden: Punt = [hx + x, hz + z];
    return [-0.5, 0.5].flatMap((opzij): Zitplek[] => {
      const bij = (plek: Punt) => bedden.flatMap((bed) => naasteRand(plek, bed[0]!, 1.6) ?? []).sort((a, b) => a.afstand - b.afstand)[0];
      const eerst = bij(midden);
      const rand = eerst && bij([eerst.plek[0] + eerst.langs[0] * opzij, eerst.plek[1] + eerst.langs[1] * opzij]);
      if (!rand) return [];
      const { langs: [lx, lz], plek: [px, pz] } = rand;
      // Van het plantvak af kijken.
      const kant = bedden.some((bed) => ligtOp([px - lz * 0.1, pz + lx * 0.1], bed)) ? -1 : 1;
      const [nx, nz] = [-lz * kant, lx * kant];
      return [{
        id: `tuin-${nummer}-${opzij < 0 ? 'a' : 'b'}`, x: px - nx * 0.05, y: TUIN_HOOG_M, z: pz - nz * 0.05,
        hoek: Math.atan2(nx, -nz), zitvlak: { hoog: ZITHOOGTE_M },
      }];
    });
  });
}

const blok = ([x, z]: Punt, half: number, tot: number): Hindernis => ({
  vlak: [[x - half, z - half], [x + half, z - half], [x + half, z + half], [x - half, z + half]], van: 0, tot,
});

/** Waar je omheen loopt: plantvakken, pergolapalen, terras, luifel en de treden bij de ingang. */
export function tuinhindernissen({ hoek, bedden }: Tuin, tuinhoog = TUIN_HOOG_M): Hindernis[] {
  const [u1, u2] = TREDEN.u;
  const luifelpalen = [LUIFEL.u[0] + 0.1, (LUIFEL.u[0] + LUIFEL.u[1]) / 2, LUIFEL.u[1] - 0.1];
  const dakpalen: number[] = [];
  for (let u = AANBOUW.dakU[0] + 1; u < AANBOUW.dakU[1]; u += AANBOUW.paal) dakpalen.push(u);
  const treden = ([[u1, 0], [u2, 0], [u2, 1], [u1, 1]] as const).map(([u, kant]) => langsGebouw(hoek, u, TREDEN.v[kant]));
  return [
    ...bedden.map(([vlak]) => ({ vlak: vlak!, van: 0, tot: tuinhoog + TUINHOOGTE.rand })),
    ...spanten(hoek).flatMap(({ buiten, binnen }) => [buiten, binnen].map((voet) => blok(voet, 0.1, tuinhoog + PERGOLA.hoog))),
    ...PARASOLS.flatMap((plek) => tafels(hoek, plek).map((tafel) => blok(tafel, 0.45, tuinhoog + 0.75))),
    ...PARASOLS.map(([x, z]) => blok([hoek[0] + x, hoek[1] + z], 0.08, tuinhoog + 2.6)),
    ...luifelpalen.map((u) => blok(langsGebouw(hoek, u, LUIFEL.v[1] - 0.29), 0.08, LUIFEL.hoog[1])),
    ...dakpalen.map((u) => blok(langsGebouw(hoek, u + 0.07, AANBOUW.dakV + 0.47), 0.09, AANBOUW.dak[0])),
    { vlak: treden, van: 0, tot: TREDEN.hoog },
  ];
}
