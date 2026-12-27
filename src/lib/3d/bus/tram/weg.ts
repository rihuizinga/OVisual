import { dichtstOpLijn, type Punt } from '../../spoor/spoorpad';
import type { Kant, Voertuigsoort } from '../soort/typen';
import { middenVan, type Kruising, type Zone } from '../vloot/oversteken';
import { maakBusweg, type Busweg } from '../weg/busweg';
import type { Ritweg } from '../weg/delft';
import { NOORDSPOOR_HEEN, NOORDSPOOR_TERUG } from './noordspoor';

/**
 * De twee sporen door de Westvest en de Phoenixstraat, uit de Basisregistratie Grootschalige Topografie van 26 december 2026.
 * In meters rond het midden van het busstation, elk in de rijrichting.
 */
const NAAR_NOORD: readonly Punt[] = [
  [200.95, 157.07], [200.64, 155.29], [200.28, 153.63], [199.84, 151.99], [199.33, 150.36], [198.76, 148.76], [198.12, 147.19],
  [197.43, 145.68], [196.48, 143.75], [103.64, -35.81], [90.78, -61.27], [86.42, -69.78], [82.99, -76.3], [37.09, -162.75],
  [30.69, -174.54], [24.14, -186.24], [-73.39, -356.95], [-77.17, -363.38], [-80.83, -369.47], [-84.74, -375.82], [-88.52, -381.82],
  [-169.54, -508.5], [-173.85, -515.32], [-182.63, -529.44], [-187.01, -536.37], [-223.23, -592.99], [-238.76, -616.73],
  [-261.6, -652.42], [-266.15, -659.24], [-270.74, -665.73], [-274.14, -670.32], [-286.32, -686.37], [-289.22, -690.34],
  [-292.06, -694.35], [-294.83, -698.4], [-297.4, -702.3], ...NOORDSPOOR_HEEN,
];
const NAAR_ZUID: readonly Punt[] = [
  [-299.84, -699.82], [-295.41, -693.22], [-290.81, -686.74], [-287.7, -682.55], [-276.39, -667.67], [-272.62, -662.54],
  [-268.54, -656.72], [-264.6, -650.8], [-238.49, -609.99], [-223.15, -585.47], [-186.07, -527.48], [-181.55, -520.49],
  [-172.49, -506.71], [-168.17, -500.05], [-91.38, -379.99], [-87.62, -374.02], [-83.91, -368], [-80.08, -361.64], [-76.5, -355.55],
  [10.18, -203.84], [17.76, -190.37], [23.44, -179.93], [84.61, -64.73], [93.55, -47.66], [192.27, 143.27], [193.65, 146.11],
  [194.67, 148.54], [195.54, 151.1], [196.26, 153.78],
];
/** Het derde spoor, aan de andere kant van het eilandperron, tussen twee wissels in het spoor naar het noorden. */
const ZIJSPOOR: readonly Punt[] = [
  [106.4, -30.47], [105.51, -32.28], [104.66, -34.2], [103.92, -36.08], [103.24, -38.04], [102.23, -41.45], [97.52, -58.66],
  [96.47, -61.87], [95.21, -64.99], [93.46, -68.64], [81.3, -92.65], [74.09, -106.59], [66.77, -120.47], [59.35, -134.3],
  [51.83, -148.08], [41.11, -167.32], [38.88, -171.09], [37.24, -173.52], [35.38, -175.96], [21.58, -192.66], [19.8, -194.88],
  [18.71, -196.33], [17.71, -197.78], [16.72, -199.31], [15.82, -200.82],
];
/** Alle sporen, voor de rails in de straat. */
export const SPOREN = [NAAR_NOORD, [...NOORDSPOOR_TERUG, ...NAAR_ZUID.slice(1)], ZIJSPOOR] as const;
const LANGS_C: readonly Punt[] = [
  ...NAAR_NOORD.filter(([, z]) => z > ZIJSPOOR[0]![1]), ...ZIJSPOOR, ...NAAR_NOORD.filter(([, z]) => z < ZIJSPOOR.at(-1)![1]),
];
/** Zo diep liggen de rails onder het perron. */
const RAILS_Y = -0.07;

/** Waar de haltes in de dienstregeling liggen; we laten de voorkant van de tram daar stoppen. Dat is een schatting. */
export const TRAMHALTES: Readonly<Record<string, Punt>> = { A: [76.6, -77.2], B: [40.6, -151.9], C: [60.9, -131.1] };
const [PRINSENHOF, NOORDEINDE]: [Punt, Punt] = [[-220.9, -576.9], [-331.9, -1087.2]];

/** De sporen langs elk perron, en aan welke kant dat ligt. Van B en C gaat lijn 19 naar het noorden, langs Prinsenhof en Noordeinde. */
const RITTEN: Readonly<Record<string, { lijn: readonly Punt[]; kant: Kant; mee: boolean }>> = {
  A: { lijn: NAAR_ZUID, kant: 1, mee: false }, B: { lijn: NAAR_NOORD, kant: 1, mee: true }, C: { lijn: LANGS_C, kant: -1, mee: true },
};

/** De rit van lijn 19 langs een perron. Waar de tram vandaan komt, is geschat. */
export function maakTramweg(letter: string): Ritweg | null {
  const [halte, rit] = [TRAMHALTES[letter], RITTEN[letter]];
  if (!halte || !rit) return null;
  const { lijn, kant, mee } = rit;
  return {
    weg: maakBusweg(lijn, mee ? [halte, PRINSENHOF, NOORDEINDE] : [halte], RAILS_Y, 0),
    kanten: [kant, 1, 1], verder: mee ? ['Prinsenhof', 'Noordeinde'] : [],
  };
}

/** Stukken spoor bij het station waar je overheen loopt, van zes meter lang. */
const [STUK_M, OPZIJ_M] = [6, 1.45];
const BEREIK = { van: -230, tot: 60 } as const;
/** Zoveel eerder dan een oversteek op het busplein gaat het spoor dicht; een tram rijdt harder. */
const EERDER_M = 26;

/** Het spoor in stukken. Komt er iets aan over een stuk, dan wacht wie een route loopt ernaast. */
export const SPOORSTUKKEN: readonly Zone[] = SPOREN.flatMap((lijn, spoor) => {
  const weg = maakBusweg(lijn, [], RAILS_Y, 0);
  const aantal = Math.floor(weg.lengte / STUK_M);
  return Array.from({ length: aantal }, (_, i): Zone => {
    const [a, b] = [weg.plekOp(i * STUK_M), weg.plekOp((i + 1) * STUK_M)];
    const hoek = ({ x, z, dx, dz }: typeof a, kant: number): Punt => [x - dz * kant * OPZIJ_M, z + dx * kant * OPZIJ_M];
    return { id: `spoor-${spoor}-${i}`, vlak: [hoek(a, -1), hoek(b, -1), hoek(b, 1), hoek(a, 1)] };
  }).filter(({ vlak }) => vlak.every(([, z]) => z > BEREIK.van && z < BEREIK.tot));
});

/** Over welke stukken spoor deze weg gaat. Ook bussen rijden over het spoor. */
export const spoorkruisingen = (weg: Busweg, { neus, lang }: Voertuigsoort): Kruising[] =>
  SPOORSTUKKEN.flatMap((stuk): Kruising[] => {
    const midden = middenVan(stuk);
    const { langs } = dichtstOpLijn(weg.punten, midden);
    const { x, z } = weg.plekOp(langs);
    if (Math.hypot(x - midden[0], z - midden[1]) > OPZIJ_M) return [];
    const eerst = langs - neus - STUK_M / 2;
    return [{ oversteek: stuk.id, van: eerst - EERDER_M, tot: eerst + STUK_M + lang }];
  });
