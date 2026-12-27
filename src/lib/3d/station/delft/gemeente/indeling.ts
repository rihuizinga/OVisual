import type { Punt } from '../../../spoor/spoorpad';
import { BALIELIJN, glasBij, OPENING } from './plan';

/** Bovenkant van het werkblad van de balies. */
export const [BLAD_Y, BLAD_DIK] = [OPENING.onder, 0.05];
export const OPENING_BLAD = BLAD_Y + BLAD_DIK;

/** Waar de meubels staan: midden, en de kant waar de voorkant naartoe kijkt. Alle plekken zijn geschat naar foto's van de eigenaar. */
export interface Stand {
  plek: Punt;
  /** Eenheidsrichting van de voorkant. */
  voor: Punt;
}
export interface Zit extends Stand {
  id: string;
  /** Zonder leuning zit je anders. */
  leuning: boolean;
}

/** Plek op de lijn van de balies, met de richting naar de hal toe. */
export function langsBaan(weg: number, naarHal = 0): Stand {
  let over = weg;
  for (let i = 1; i < BALIELIJN.length; i++) {
    const [a, b] = [BALIELIJN[i - 1]!, BALIELIJN[i]!];
    const [dv, du] = [b[0] - a[0], b[1] - a[1]];
    const lang = Math.hypot(dv, du);
    if (over <= lang || i === BALIELIJN.length - 1) {
      const voor: Punt = [du / lang, -dv / lang];
      const deel = over / lang;
      return { plek: [a[0] + dv * deel + voor[0] * naarHal, a[1] + du * deel + voor[1] * naarHal], voor };
    }
    over -= lang;
  }
  throw new Error('Deze lijn heeft geen lengte');
}

export const AANTAL_BALIES = 12;
const [EERSTE, LAATSTE] = [OPENING.van + 1, OPENING.tot - 1];
export const BALIE_BREED = (LAATSTE - EERSTE) / AANTAL_BALIES;
/** Midden van balie 1 tot en met 12, van de trap af naar het noorden. */
export const balieWeg = (nummer: number) => EERSTE + BALIE_BREED * (nummer - 0.5);
/** De schotten staan links en rechts van elke balie. */
export const SCHOTTEN = Array.from({ length: AANTAL_BALIES + 1 }, (_, i) => EERSTE + BALIE_BREED * i);

const om = ([v, u]: Punt): Punt => [-v, -u];
/** Vanuit een stand: `opzij` naar links gezien vanaf de voorkant, en `vooruit`. */
export function vanaf({ plek, voor }: Stand, opzij: number, vooruit: number): Punt {
  return [plek[0] + voor[1] * opzij + voor[0] * vooruit, plek[1] - voor[0] * opzij + voor[1] * vooruit];
}

/** Hier sta je als je iets vraagt: zo ver dat wie op een stoel zit, nog kan opstaan. */
export const VOOR_BALIE_M = 1.9;
/** Twee stoelen voor elke balie. */
export const BALIESTOELEN: readonly Zit[] = Array.from({ length: AANTAL_BALIES }, (_, i) => i + 1).flatMap((nummer) => {
  const stand = langsBaan(balieWeg(nummer));
  return [-0.42, 0.42].map((opzij, k): Zit => ({
    id: `gemeente-balie-${nummer}-${k + 1}`, plek: vanaf(stand, opzij, 1.02), voor: om(stand.voor), leuning: true,
  }));
});

/** Eilandbanken in het verlengde van de zuilen; om en om met een leuning in het midden. */
export const [BANK_LANG, BANK_BREED, BANK_HOOG] = [2.7, 1.35, 0.46];
export const BANKEN: readonly (Stand & { leuning: boolean })[] = [-22.3, -30.3, -38.3, -46.3].map((u, i) => {
  const helling = glasBij(u + 0.5) - glasBij(u - 0.5);
  const lang = Math.hypot(helling, 1);
  return { plek: [glasBij(u) + 4.6, u], voor: [1 / lang, -helling / lang], leuning: i % 2 === 0 };
});
const PER_BANK = [[1, -0.75], [1, 0.75], [-1, -0.75], [-1, 0.75]] as const;
export const BANKPLEKKEN: readonly Zit[] = BANKEN.flatMap((bank, i) => PER_BANK.map(([kant, opzij]): Zit => ({
  id: `gemeente-bank-${i + 1}-${kant > 0 ? 'hal' : 'raam'}-${opzij > 0 ? 2 : 1}`,
  plek: vanaf(bank, opzij, kant * (BANK_BREED / 2 - 0.27)), voor: kant > 0 ? bank.voor : om(bank.voor), leuning: false,
})));

/** De witte ontvangstbalie, links van de trap: drie schuine delen. */
export const ONTVANGST: Stand = { plek: [-37.4, 1.5], voor: [0, -1] };
export const ONTVANGST_DELEN = [
  { opzij: -1.85, terug: -0.36, graden: 22 }, { opzij: 0, terug: 0, graden: 0 }, { opzij: 1.85, terug: -0.36, graden: -22 },
];

/** Zithoek bij het raam, met ronde tafels. */
export const TAFELS: readonly Punt[] = [[-46.6, 1.6], [-48.2, -2.4]];
const RONDOM_TAFEL = [20, 140, 260];
export const TAFELSTOELEN: readonly Zit[] = TAFELS.flatMap(([v, u], i) => RONDOM_TAFEL.map((graden, k): Zit => {
  const hoek = ((graden + i * 45) * Math.PI) / 180;
  const naar: Punt = [Math.cos(hoek), Math.sin(hoek)];
  return { id: `gemeente-tafel-${i + 1}-${k + 1}`, plek: [v + naar[0] * 0.78, u + naar[1] * 0.78], voor: om(naar), leuning: true };
}));

const langsGlas = (u: number, ver: number): Stand => ({ plek: [glasBij(u) + ver, u], voor: [1, 0] });
/** Zuilen met een scherm: hier trek je een nummer. */
export const NUMMERZUILEN: readonly Stand[] = [-13, -14.6, -16.2].map((u) => langsGlas(u, 1.5));
/** Lichte eiken schermwanden met een werkblad, langs het glas. */
export const EIKEN: readonly Stand[] = [-22.3, -30.3, -38.3].map((u) => langsGlas(u, 0.8));
export const [EIK_LANG, EIK_DIEP, EIK_HOOG] = [3, 0.75, 1.8];

/** Schermen aan stangen; ze zijn van twee kanten te lezen. */
export const SCHERMEN: readonly Punt[] = [-19.8, -42.3].map((u) => [glasBij(u) + 7, u]);

/** Glazen spreekkamers achterin. */
export const KAMERS = { voor: -62.2, west: glasBij(-64) + 3.2, midden: glasBij(-64) + 6.6, oost: glasBij(-64) + 10 } as const;

export const ZITPLEKKEN: readonly Zit[] = [...BALIESTOELEN, ...BANKPLEKKEN, ...TAFELSTOELEN];

/** Een blok op de vloer waar je niet doorheen loopt. */
const blok = (stand: Stand, breed: number, diep: number): Punt[] =>
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => vanaf(stand, (x! * breed) / 2, (z! * diep) / 2));

export const HINDERNISSEN: readonly { vlak: readonly Punt[]; hoog: number }[] = [
  ...BANKEN.map((bank) => ({ vlak: blok(bank, BANK_LANG, BANK_BREED), hoog: 0.9 })),
  ...[...BALIESTOELEN, ...TAFELSTOELEN].map((stoel) => ({ vlak: blok(stoel, 0.44, 0.44), hoog: 0.85 })),
  ...TAFELS.map((plek) => ({ vlak: blok({ plek, voor: [0, 1] }, 0.7, 0.7), hoog: 0.75 })),
  ...ONTVANGST_DELEN.map(({ opzij, terug, graden }) => {
    const hoek = (graden * Math.PI) / 180;
    return { vlak: blok({ plek: vanaf(ONTVANGST, opzij, terug), voor: [Math.sin(hoek), -Math.cos(hoek)] }, 2, 0.8), hoog: 1.1 };
  }),
  ...NUMMERZUILEN.map((stand) => ({ vlak: blok(stand, 0.5, 0.4), hoog: 1.5 })),
  ...EIKEN.map((stand) => ({ vlak: blok(stand, EIK_LANG, EIK_DIEP), hoog: EIK_HOOG })),
  { vlak: [[KAMERS.west, -65.9], [KAMERS.west, KAMERS.voor], [KAMERS.oost + 0.6, KAMERS.voor], [KAMERS.oost + 0.6, -65.9]], hoog: 2.6 },
];
