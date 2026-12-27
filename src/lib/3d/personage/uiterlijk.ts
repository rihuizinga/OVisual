import { PATRONEN, type Patroon } from './tekening/stoffen';

export const LEEFTIJDEN = ['kind', 'tiener', 'volwassen', 'oud'] as const;
export const GEZICHTSVORMEN = ['ovaal', 'rond', 'hoekig', 'smal', 'hart'] as const;
export const HAARSOORTEN = [
  'kaal',
  'opgeschoren',
  'kort',
  'scheiding',
  'krullen',
  'afro',
  'bob',
  'lang',
  'golvend',
  'staart',
  'knot',
  'dubbeleknot',
  'vlechten',
  'dreads',
  'hoofddoek',
] as const;
export const BAARDEN = ['geen', 'stoppels', 'snor', 'kort', 'vol'] as const;
export const BOVENSOORTEN = ['shirt', 'overhemd', 'overhemdkort', 'trui', 'coltrui', 'hoodie', 'jurk'] as const;
export const JASSOORTEN = [
  'geen',
  'jack',
  'winterjas',
  'regenjas',
  'bodywarmer',
  'mantel',
  'blazer',
  'hesje',
  'dienstvest',
  'vest',
  'uniform',
  'schort',
  'dienstblazer',
  'politie',
] as const;
export const ONDERSOORTEN = ['jeans', 'recht', 'wijd', 'kort', 'rok', 'langerok'] as const;
export const SCHOENSOORTEN = ['sneakers', 'nette', 'laarzen', 'enkellaarsjes'] as const;
export const HOEDEN = ['geen', 'muts', 'pet', 'hoed', 'kerstmuts', 'helm', 'dienstpet'] as const;
export const DASSEN = ['geen', 'stropdas', 'sjaaltje', 'naamkaartje'] as const;
export const BRILLEN = ['geen', 'rond', 'recht'] as const;
export const TASSEN = ['geen', 'rugzak', 'schoudertas', 'draagtas', 'heuptas'] as const;
export const INHAND = ['niets', 'telefoon', 'koffie'] as const;

/** Wat een schoonmaker bij zich heeft. */
export const GEREEDSCHAP = ['geen', 'doek', 'dweil', 'grijper', 'kar'] as const;
export type Gereedschap = (typeof GEREEDSCHAP)[number];

type Uit<T extends readonly string[]> = T[number];
interface Stuk<S> {
  soort: S;
  kleur: string;
}

/** Hoe iemand eruitziet. Bewaarbaar als tekst; `leesUiterlijk` controleert alles bij het teruglezen. */
export interface Uiterlijk {
  versie: 1;
  lijf: {
    leeftijd: Uit<typeof LEEFTIJDEN>;
    /** Meters, van kruin tot voetzool. */
    lengte: number;
    /** 0 is slank, 1 is stevig. */
    bouw: number;
    /** 0 is brede schouders, 1 is taille en heupen. */
    vorm: number;
  };
  gezicht: { vorm: Uit<typeof GEZICHTSVORMEN>; huid: string; ogen: string };
  haar: Stuk<Uit<typeof HAARSOORTEN>> & { baard: Uit<typeof BAARDEN> };
  kleding: {
    boven: Stuk<Uit<typeof BOVENSOORTEN>> & { patroon: Patroon };
    jas: Stuk<Uit<typeof JASSOORTEN>>;
    onder: Stuk<Uit<typeof ONDERSOORTEN>>;
    schoenen: Stuk<Uit<typeof SCHOENSOORTEN>>;
  };
  accessoires: {
    hoed: Stuk<Uit<typeof HOEDEN>>;
    bril: Uit<typeof BRILLEN>;
    tas: Stuk<Uit<typeof TASSEN>>;
    /** Kleur van de sjaal, of geen sjaal. */
    sjaal: string | null;
    das: Stuk<Uit<typeof DASSEN>>;
    koptelefoon: boolean;
    /** Kleur van de rolkoffer, of geen koffer. */
    koffer: string | null;
    stok: boolean;
    /** Kleur van de rolstoel waar iemand in zit. Wie er een heeft, gebruikt geen koffer of stok. */
    rolstoel?: string | null;
    inHand: Uit<typeof INHAND>;
    /** Kleur van de handschoenen, of blote handen. */
    handschoenen: string | null;
    gereedschap: Gereedschap;
  };
}

export const STANDAARD: Uiterlijk = {
  versie: 1,
  lijf: { leeftijd: 'volwassen', lengte: 1.76, bouw: 0.35, vorm: 0.45 },
  gezicht: { vorm: 'ovaal', huid: '#e3b08c', ogen: '#5b7f8f' },
  haar: { soort: 'scheiding', kleur: '#4a2f1d', baard: 'geen' },
  kleding: {
    boven: { soort: 'trui', kleur: '#e8dcc4', patroon: 'brei' },
    jas: { soort: 'jack', kleur: '#1f4e79' },
    onder: { soort: 'jeans', kleur: '#2f3f5c' },
    schoenen: { soort: 'sneakers', kleur: '#e9e5dc' },
  },
  accessoires: {
    hoed: { soort: 'geen', kleur: '#b8332f' },
    bril: 'geen',
    tas: { soort: 'rugzak', kleur: '#d99a2b' },
    sjaal: null,
    das: { soort: 'geen', kleur: '#d99a2b' },
    koptelefoon: false,
    koffer: null,
    stok: false,
    inHand: 'niets',
    handschoenen: null,
    gereedschap: 'geen',
  },
};

type Los = Record<string, unknown>;
const los = (waarde: unknown): Los => (typeof waarde === 'object' && waarde !== null ? (waarde as Los) : {});
const uit = <T extends string>(lijst: readonly T[], waarde: unknown, anders: T): T =>
  lijst.includes(waarde as T) ? (waarde as T) : anders;
const isKleur = (waarde: unknown): waarde is string => typeof waarde === 'string' && /^#[0-9a-f]{6}$/i.test(waarde);
const kleur = (waarde: unknown, anders: string) => (isKleur(waarde) ? waarde : anders);
const kleurOfNiets = (waarde: unknown) => (isKleur(waarde) ? waarde : null);
const getal = (waarde: unknown, van: number, tot: number, anders: number) =>
  typeof waarde === 'number' && Number.isFinite(waarde) ? Math.min(tot, Math.max(van, waarde)) : anders;

function leesKleding(waarde: unknown): Uiterlijk['kleding'] {
  const [k, s] = [los(waarde), STANDAARD.kleding];
  const [boven, jas, onder, schoenen] = [los(k.boven), los(k.jas), los(k.onder), los(k.schoenen)];
  return {
    boven: {
      soort: uit(BOVENSOORTEN, boven.soort, s.boven.soort),
      kleur: kleur(boven.kleur, s.boven.kleur),
      patroon: uit(PATRONEN, boven.patroon, 'effen'),
    },
    jas: { soort: uit(JASSOORTEN, jas.soort, 'geen'), kleur: kleur(jas.kleur, s.jas.kleur) },
    onder: { soort: uit(ONDERSOORTEN, onder.soort, s.onder.soort), kleur: kleur(onder.kleur, s.onder.kleur) },
    schoenen: { soort: uit(SCHOENSOORTEN, schoenen.soort, s.schoenen.soort), kleur: kleur(schoenen.kleur, s.schoenen.kleur) },
  };
}

function leesAccessoires(waarde: unknown): Uiterlijk['accessoires'] {
  const a = los(waarde);
  const [hoed, tas, das] = [los(a.hoed), los(a.tas), los(a.das)];
  return {
    hoed: { soort: uit(HOEDEN, hoed.soort, 'geen'), kleur: kleur(hoed.kleur, STANDAARD.accessoires.hoed.kleur) },
    bril: uit(BRILLEN, a.bril, 'geen'),
    tas: { soort: uit(TASSEN, tas.soort, 'geen'), kleur: kleur(tas.kleur, STANDAARD.accessoires.tas.kleur) },
    sjaal: kleurOfNiets(a.sjaal),
    das: { soort: uit(DASSEN, das.soort, 'geen'), kleur: kleur(das.kleur, STANDAARD.accessoires.das.kleur) },
    koptelefoon: a.koptelefoon === true,
    koffer: kleurOfNiets(a.koffer),
    stok: a.stok === true,
    ...(isKleur(a.rolstoel) && { rolstoel: a.rolstoel }),
    inHand: uit(INHAND, a.inHand, 'niets'),
    handschoenen: kleurOfNiets(a.handschoenen),
    gereedschap: uit(GEREEDSCHAP, a.gereedschap, 'geen'),
  };
}

/** Maakt van iets onbekends een geldig uiterlijk; wat niet klopt, wordt gewoon. Null als het er helemaal geen is. */
export function leesUiterlijk(waarde: unknown): Uiterlijk | null {
  const u = los(waarde);
  if (u.versie !== 1) return null;
  const [lijf, gezicht, haar] = [los(u.lijf), los(u.gezicht), los(u.haar)];
  return {
    versie: 1,
    lijf: {
      leeftijd: uit(LEEFTIJDEN, lijf.leeftijd, 'volwassen'),
      lengte: getal(lijf.lengte, 1, 2.1, STANDAARD.lijf.lengte),
      bouw: getal(lijf.bouw, 0, 1, STANDAARD.lijf.bouw),
      vorm: getal(lijf.vorm, 0, 1, STANDAARD.lijf.vorm),
    },
    gezicht: {
      vorm: uit(GEZICHTSVORMEN, gezicht.vorm, 'ovaal'),
      huid: kleur(gezicht.huid, STANDAARD.gezicht.huid),
      ogen: kleur(gezicht.ogen, STANDAARD.gezicht.ogen),
    },
    haar: {
      soort: uit(HAARSOORTEN, haar.soort, STANDAARD.haar.soort),
      kleur: kleur(haar.kleur, STANDAARD.haar.kleur),
      baard: uit(BAARDEN, haar.baard, 'geen'),
    },
    kleding: leesKleding(u.kleding),
    accessoires: leesAccessoires(u.accessoires),
  };
}
