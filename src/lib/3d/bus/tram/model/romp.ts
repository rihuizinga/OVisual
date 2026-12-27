import type { Punt } from '../../../spoor/spoorpad';
import { buis, doos, stang, zacht, type Verf, type Vorm } from '../../../station/basis/vormen';
import { bandMetDeuren, deksel, mantel, rondVak, vak, wand } from '../../model/plaat';
import { BAK, BALG_M, DEUR_BOVEN, deurenIn, HALF, HOOG, NEUS_M, type Baksoort } from '../maten';

/** Rood met wit, de kleuren van HTM. Hoe ze over de tram verdeeld zijn, is geschat. */
export const LAK = {
  wit: { kleur: '#e9ebec', ruw: 0.28 },
  rood: { kleur: '#c4161c', ruw: 0.28 },
  zwart: { kleur: '#14171a', ruw: 0.18 },
  rubber: { kleur: '#24272a', ruw: 0.9 },
  donker: { kleur: '#2a2d30', ruw: 0.6 },
  grijs: { kleur: '#b9bec2', ruw: 0.5 },
} satisfies Record<string, Verf>;

const DIK = 0.05;
const { rok, zoom, plint, ruitOnder, ruitBoven, kroon, dakrand, dak, kast } = HOOG;
/** Tot hier is de kop rood. */
const ROOD_M = 1.9;
const EIND = BAK - BALG_M;

const RUITEN: Record<string, readonly Punt[]> = {
  'kop-1': [[1.05, 1.75], [1.98, 3.2], [3.28, 4.65], [4.73, 6.1], [7.7, 8.35]],
  'kop1': [[1.05, 1.75], [2.95, 4.5], [4.58, 6.1], [7.7, 8.35]],
  'midden-1': [[0.4, 1.7], [1.78, 3.15], [3.23, 4.6], [4.68, 6.1], [7.7, 8.35]],
  'midden1': [[0.4, 1.7], [1.78, 3.15], [3.23, 4.6], [4.68, 6.1], [7.7, 8.35]],
};
export const ruitenVan = (soort: Baksoort, kant: 1 | -1) => RUITEN[`${soort}${kant}`]!;

/** De ronde neus, van links naar rechts als (x, z). */
const RECHTS: readonly Punt[] = [[0.4, 0.015], [0.7, 0.07], [0.94, 0.19], [1.12, 0.4], [1.23, 0.67], [HALF, NEUS_M]];
export const NEUS: readonly Punt[] = [...[...RECHTS].reverse().map(([x, z]): Punt => [-x, z]), [0, 0], ...RECHTS];

/** De voorruit helt achterover; aan de zijkant sluit de neus op de rechte wand aan. */
export const helling = (y: number) => Math.max(0, y - plint) * 0.24;
export const neuslaag = (y: number, uit = 0) => ({
  y, plek: ([x, z]: Punt): Punt => [x, z + (helling(y) - uit) * (1 - z / NEUS_M)],
});

function zijkant(soort: Baksoort, kant: 1 | -1): Vorm[] {
  const deuren = deurenIn(soort, kant);
  const begin = soort === 'kop' ? NEUS_M : BALG_M;
  const grenzen = [begin, ...deuren.flatMap(({ van, tot }) => [van, tot]), EIND];
  const delen: Vorm[] = [];
  for (let i = 0; i < grenzen.length; i += 2) {
    const [van, tot] = [grenzen[i]!, grenzen[i + 1]!];
    delen.push(wand(vak(van, tot, rok, zoom), [], HALF - 0.02, DIK, kant, LAK.donker));
    // De wielen zitten achter de platen; de plaat bij het draaistel loopt lager door.
    delen.push(wand(vak(van, tot, zoom, plint), [], HALF, DIK, kant, soort === 'kop' && i === 0 ? LAK.rood : LAK.wit));
  }
  const ruiten = ruitenVan(soort, kant).map(([a, b]) => rondVak(a, b, ruitOnder, ruitBoven, 0.06));
  delen.push(wand(bandMetDeuren([begin, EIND], [plint, kroon], deuren, DEUR_BOVEN), ruiten, HALF - 0.004, DIK, kant, LAK.zwart));
  const rood = soort === 'kop' ? ROOD_M : begin;
  if (rood > begin) delen.push(wand(vak(begin, rood, kroon, dakrand), [], HALF, DIK, kant, LAK.rood));
  delen.push(wand(vak(rood, EIND, kroon, dakrand), [], HALF, DIK, kant, LAK.wit));
  for (const { van, tot } of deuren) delen.push(doos([DIK, 0.07, tot - van], [kant * (HALF - DIK / 2), 0.23, (van + tot) / 2], LAK.donker));
  return delen;
}

function kop(): Vorm[] {
  const top = [...NEUS.map((punt) => neuslaag(dakrand).plek(punt)), [HALF, ROOD_M] as Punt, [-HALF, ROOD_M] as Punt];
  return [
    mantel(NEUS, [neuslaag(rok, -0.12), neuslaag(zoom, -0.02)], LAK.donker),
    mantel(NEUS, [neuslaag(zoom), neuslaag(0.7, 0.02), neuslaag(plint)], LAK.rood),
    mantel(NEUS, [neuslaag(plint), neuslaag(ruitOnder + 0.04)], LAK.zwart),
    // Boven de voorruit zit het bord met de bestemming achter zwart glas.
    mantel(NEUS, [neuslaag(2.42), neuslaag(2.78)], LAK.zwart),
    mantel(NEUS, [neuslaag(2.78), neuslaag(dakrand)], LAK.rood),
    deksel(top, dakrand, LAK.rood),
    zacht([2.3, 0.1, 0.05], [0, 0.3, 0.11], LAK.rubber, 0.02),
    stang([-0.5, ruitOnder + 0.06, 0], [0.45, ruitOnder + 0.1, 0], 0.014, LAK.rubber, 4),
    ...[-1, 1].flatMap((kant) => [
      stang([kant * 1.2, 2.45, 0.75], [kant * 1.44, 2.4, 0.6], 0.02, LAK.donker, 5),
      zacht([0.14, 0.32, 0.1], [kant * 1.46, 2.08, 0.58], LAK.zwart, 0.04),
    ]),
  ];
}

/** Dak met kasten vol apparaten erop. */
function dakdelen(soort: Baksoort): Vorm[] {
  const van = soort === 'kop' ? ROOD_M - 0.1 : BALG_M;
  const lang = EIND - van;
  return [
    zacht([HALF * 2, dak - dakrand + 0.08, lang], [0, dakrand - 0.08, van + lang / 2], LAK.wit, 0.07),
    ...[0.27, 0.72].map((deel) =>
      zacht([1.75, kast - dak + 0.03, lang * 0.38], [0, dak - 0.03, van + lang * deel], LAK.grijs, 0.09)),
  ];
}

/** Een halve harmonica: donkere ribben rondom, iets smaller dan de bak. */
function balg(van: number): Vorm[] {
  const midden = van + BALG_M / 2;
  // Hij steekt een stukje over de naad, zodat er in een bocht geen kier is.
  const lang = BALG_M + 0.12;
  return [
    ...[-1, 1].flatMap((kant) => [
      doos([0.04, 2.6, lang], [kant * (HALF - 0.08), 0.35, midden], LAK.rubber),
      ...[-0.06, 0.02, 0.1].map((dz) => doos([0.05, 2.62, 0.025], [kant * (HALF - 0.05), 0.35, midden + dz - 0.02], LAK.rubber)),
    ]),
    doos([HALF * 2 - 0.12, 0.06, lang], [0, 2.93, midden], LAK.rubber),
  ];
}

/** Twee assen midden onder de bak; alleen de onderkant van de wielen steekt onder de platen uit. */
function wielstel(): Vorm[] {
  return [3.45, 5.25].flatMap((z) => [-0.72, 0.72].map((x) =>
    buis(0.3, 0.1, [0, 0, 0], { kleur: '#6d7276', ruw: 0.4, metaal: 0.6 }, 20).rotateZ(Math.PI / 2).translate(x, 0.3, z)));
}

export function bouwRomp(soort: Baksoort): Vorm[] {
  return [
    ...zijkant(soort, -1), ...zijkant(soort, 1), ...dakdelen(soort), ...balg(EIND), ...wielstel(),
    ...(soort === 'kop' ? kop() : balg(0)),
    // De bodem, zodat je niet onder de tram door kijkt.
    doos([HALF * 1.85, 0.04, BAK - 0.6], [0, 0.26, BAK / 2 + 0.2], LAK.rubber),
  ];
}
