import { doos, stang, voegSamen, zacht, type Verf, type Vorm } from '../../station/basis/vormen';
import type { Punt } from '../../spoor/spoorpad';
import { ASSEN, DEUREN, DEUR_BOVEN, DEUR_ONDER, HALF, HOOG, LANG, WIEL } from './maten';
import { helling, NEUS, ROND, STAART, ZIJWAND } from './omtrek';
import { bandMetDeuren, deksel, mantel, rondVak, vak, wand } from './plaat';

/** Wit met rood, de kleuren van het vervoer in de regio Haaglanden. De verdeling over de bus is geschat. */
export const LAK = {
  wit: { kleur: '#e9ebec', ruw: 0.28 },
  rood: { kleur: '#c4161c', ruw: 0.28 },
  zwart: { kleur: '#14171a', ruw: 0.18 },
  rubber: { kleur: '#1b1c1e', ruw: 0.85 },
  donker: { kleur: '#2a2d30', ruw: 0.6 },
} satisfies Record<string, Verf>;

const DIK = 0.05;
const { rok, plint, ruitOnder, ruitBoven, kroon, dakrand, dak } = HOOG;

/** De ruiten langs de zijkant, als begin en eind. Rechts zitten de deuren ertussen. */
const RUITEN: Record<'links' | 'rechts', readonly Punt[]> = {
  links: [[0.62, 1.95], [2.03, 3.55], [3.63, 5.15], [5.23, 6.75], [6.83, 8.2], [8.28, 9.45]],
  rechts: [[2.08, 3.15], [3.23, 4.25], [5.75, 6.95], [7.03, 8.2], [8.28, 9.45]],
};
export const ruitenVan = (kant: 1 | -1): readonly Punt[] => (kant === 1 ? RUITEN.rechts : RUITEN.links);

/** Onderrand van de zijkant, met ronde uitsparingen voor de wielen. */
function onderrand(): Punt[] {
  const boog = (as: number): Punt[] => Array.from({ length: 13 }, (_, i): Punt => {
    const hoek = Math.PI * (1 - (i - 1) / 10);
    // De eerste en laatste punten lopen recht omlaag.
    if (i === 0 || i === 12) return [as + WIEL.kast * (i === 0 ? -1 : 1), rok];
    return [as + WIEL.kast * Math.cos(hoek), Math.max(rok, WIEL.straal + (plint - 0.03 - WIEL.straal) * Math.sin(hoek))];
  });
  return [[ZIJWAND.van, rok], ...boog(ASSEN.voor), ...boog(ASSEN.achter), [ZIJWAND.tot, rok]];
}

/** Het rood loopt schuin op naar achteren. */
const SCHUIN = { onder: 5.75, boven: 6.35 } as const;

/** Snijdt een omtrek bij de schuine lijn; `achter` is het rode deel. */
function snij(omtrek: readonly Punt[], achter: boolean): Punt[] {
  const lijn = (y: number) => SCHUIN.onder + ((y - rok) / (dakrand - rok)) * (SCHUIN.boven - SCHUIN.onder);
  const over = ([z, y]: Punt) => (z - lijn(y)) * (achter ? 1 : -1);
  return omtrek.flatMap((hier, i) => {
    const volgend = omtrek[(i + 1) % omtrek.length]!;
    const [a, b] = [over(hier), over(volgend)];
    const deel = a / (a - b);
    const op: Punt = [hier[0] + (volgend[0] - hier[0]) * deel, hier[1] + (volgend[1] - hier[1]) * deel];
    return [...(a >= 0 ? [hier] : []), ...(a * b < 0 ? [op] : [])];
  });
}

function zijkant(kant: 1 | -1): Vorm[] {
  const deuren = kant === 1 ? DEUREN : [];
  const delen: Vorm[] = [];
  // Onder de ruiten: stukken tussen de deuren door.
  const onder = onderrand();
  const grenzen = [ZIJWAND.van, ...deuren.flatMap(({ van, tot }) => [van, tot]), ZIJWAND.tot];
  for (let i = 0; i < grenzen.length; i += 2) {
    const [a, b] = [grenzen[i]!, grenzen[i + 1]!];
    const rand = onder.filter(([z]) => z > a && z < b);
    const stuk: Punt[] = [[a, rok], ...rand, [b, rok], [b, plint], [a, plint]];
    for (const achter of [false, true]) {
      const helft = snij(stuk, achter);
      if (helft.length > 2) delen.push(wand(helft, [], HALF, DIK, kant, achter ? LAK.rood : LAK.wit));
    }
  }
  const ruiten = ruitenVan(kant).map(([a, b]) => rondVak(a, b, ruitOnder, ruitBoven, 0.05));
  const band = bandMetDeuren([ZIJWAND.van, ZIJWAND.tot], [plint, kroon], deuren, DEUR_BOVEN);
  delen.push(wand(band, ruiten, HALF - 0.004, DIK, kant, LAK.zwart));
  const boven = vak(ZIJWAND.van, ZIJWAND.tot, kroon, dakrand);
  for (const achter of [false, true]) delen.push(wand(snij(boven, achter), [], HALF, DIK, kant, achter ? LAK.rood : LAK.wit));
  // Zwarte bak om elk wiel, en een drempel onder elke deur.
  for (const as of [ASSEN.voor, ASSEN.achter]) {
    delen.push(doos([0.02, 0.65, WIEL.kast * 2], [kant * 0.8, 0.28, as], LAK.rubber));
    const kuil = vak(as - WIEL.kast, as + WIEL.kast, rok, plint - 0.02);
    delen.push(wand(kuil, [], WIEL.opzij + WIEL.breed / 2 - 0.015, 0.01, kant, LAK.rubber));
  }
  for (const { van, tot } of deuren) {
    delen.push(doos([DIK, 0.06, tot - van], [HALF - DIK / 2, DEUR_ONDER - 0.06, (van + tot) / 2], LAK.donker));
  }
  return delen;
}

const schuif = (dz: number, inzet = 0) => ([x, z]: Punt): Punt => {
  const [mx, mz] = [1 - inzet / HALF, 1 - (2 * inzet) / LANG];
  return [x * mx, LANG / 2 + (z - LANG / 2) * mz + dz];
};

function voorkant(): Vorm[] {
  const laag = (y: number, uit = 0) => ({ y, plek: schuif(helling(y) - uit) });
  return [
    mantel(NEUS, [{ y: 0.26, plek: schuif(0.07) }, laag(0.34, 0.01), laag(0.5, 0.025), laag(0.62, 0.02)], LAK.donker),
    mantel(NEUS, [laag(0.62, 0.02), laag(0.75, 0.012), laag(0.9)], LAK.rood),
    mantel(NEUS, [laag(0.9), laag(1.0)], LAK.zwart),
    // Boven de voorruit zit het bord met de bestemming achter zwart glas.
    mantel(NEUS, [laag(2.28), laag(dakrand)], LAK.zwart),
  ];
}

function achterkant(): Vorm[] {
  const laag = (y: number) => ({ y, plek: schuif(0) });
  return [
    mantel(STAART, [laag(0.3), laag(0.6)], LAK.donker),
    mantel(STAART, [laag(0.6), laag(1.55)], LAK.rood),
    mantel(STAART, [laag(1.55), laag(2.42)], LAK.zwart),
    mantel(STAART, [laag(2.42), laag(dakrand)], LAK.rood),
    zacht([1.5, 0.5, 0.03], [0, 0.72, LANG - 0.005], LAK.donker, 0.01),
    ...[0.8, 0.88, 0.96, 1.04, 1.12].map((y) => doos([1.4, 0.03, 0.05], [0, y, LANG - 0.005], LAK.zwart)),
  ];
}

function dakdelen(): Vorm[] {
  const laag = (y: number, inzet: number) => ({ y, plek: schuif(y < 2.8 ? helling(y) * 0.5 : 0.06, inzet) });
  const rand = laag(dak, 0.3);
  return [
    mantel(ROND, [laag(dakrand, 0), laag(dakrand + 0.09, 0.02), laag(dakrand + 0.16, 0.08), laag(dak - 0.01, 0.18), rand], LAK.wit),
    deksel(ROND.slice(0, -1).map((punt) => rand.plek(punt)), dak, LAK.wit),
    // Accu's voorop en de luchtkoeling achterop, met schuine randen.
    zacht([1.75, 0.3, 3], [0, dak - 0.02, 2.5], LAK.wit, 0.1),
    zacht([1.75, 0.3, 2.1], [0, dak - 0.02, 5.4], LAK.wit, 0.1),
    zacht([1.6, 0.22, 1.9], [0, dak - 0.02, 7.9], { kleur: '#c9cdd0', ruw: 0.5 }, 0.08),
  ];
}

/** Buitenspiegels op armen voor de neus, en de ruitenwissers. */
function aanhang(): Vorm[] {
  return [
    ...[-1, 1].flatMap((kant) => [
      stang([kant * 1.05, 2.5, 0.2], [kant * 1.42, 2.4, 0.02], 0.022, LAK.donker, 5),
      stang([kant * 1.42, 2.4, 0.02], [kant * 1.42, 2.2, 0], 0.022, LAK.donker, 5),
      zacht([0.2, 0.4, 0.1], [kant * 1.42, 1.82, 0], LAK.zwart, 0.04),
    ]),
    stang([-0.6, 1.02, -0.02], [0.1, 1.06, -0.03], 0.012, LAK.rubber, 4),
    stang([0.25, 1.02, -0.02], [0.95, 1.08, 0.06], 0.012, LAK.rubber, 4),
    // De bodem, zodat je niet onder de bus door kijkt.
    doos([HALF * 1.9, 0.04, LANG - 0.5], [0, 0.27, LANG / 2], LAK.rubber),
  ];
}

export const bouwRomp = (): Vorm =>
  voegSamen([...zijkant(-1), ...zijkant(1), ...voorkant(), ...achterkant(), ...dakdelen(), ...aanhang()]);
