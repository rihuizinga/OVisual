import type { Schapsoort } from '@/lib/winkel/producten';
import type { Winkelsoort } from './typen';

/** Een winkel met schappen rondom, waar je zelf pakt en bij iemand aan de toonbank betaalt. */
export interface Assortiment {
  /** Langs de zijwand; het eerste ligt ook achter de toonbank. */
  wand: readonly Schapsoort[];
  /** Achterin links en rechts, naast de koeling als die er is. */
  rug: readonly [links: readonly Schapsoort[], rechts: readonly Schapsoort[]];
  /** Lage schappen in het midden, per kant. */
  midden: readonly (readonly Schapsoort[])[];
  /** Onder de toonbank, voor een laatste aankoop. */
  balie: readonly Schapsoort[];
  /** Koelingen met drinken; 0 als de zaak dat niet verkoopt. */
  deuren: number;
  /** Wat het personeel aan de toonbank voor je klaarmaakt. */
  kaart?: readonly Schapsoort[];
}

/** Wat er achter de toonbank staat om op te koken. */
export type Toestel = 'spit' | 'bakplaat' | 'rijst' | 'fornuis';

/** Een zaak met een zithoek, waar het personeel je eten maakt van de kaart. */
export interface Eethuis {
  kaart: readonly Schapsoort[];
  /** Wat er boven het menubord staat. */
  kop: string;
  toestel: Toestel;
  /** Wat je zelf uit de koeling pakt, per deur; anders is er één deur met drinken. */
  koeling?: readonly Schapsoort[];
  /** Een grote klok boven de bank. */
  klok?: boolean;
}

/** Koffie en gebak aan een lange toonbank, met tafeltjes ervoor. */
export interface Cafe {
  /** Waar de zaak om bekendstaat komt eerst. */
  kaart: readonly Schapsoort[];
  /** Welk deel van de toonbank een glazen vitrine is. */
  vitrine: number;
  /** Wat er aan de wand achter de toonbank ligt. */
  wand?: readonly Schapsoort[];
}

interface Zaakplan {
  /** Huiskleur als het station er geen weet. */
  tint: string;
  klanten: number;
  personeel: number;
  kleinst?: { breed: number; diep: number; hoog: number };
  waren?: Assortiment;
  eten?: Eethuis;
  cafe?: Cafe;
  /** Hier ga je niet naar binnen: je staat voor een muur met vakjes, of voor een luik met iemand erachter. */
  ervoor?: 'muur' | 'luik';
  /** Zo breed moet het pand zijn voor een glazen voorkant; smaller past er naast de deur geen ruit meer. */
  glas?: number;
  /** Je scant zelf en gaat met je bonnetje door een poortje. */
  poortjes?: true;
}

/** Kleiner past er niets werkends in; anders zou de inrichting door de wanden steken. */
const KLEINST = { breed: 3, diep: 3, hoog: 2.4 };
const ETEN: Assortiment['rug'] = [['brood', 'fruit'], ['snack']];

/**
 * Alle soorten winkels bij elkaar. Een nieuwe winkel met schappen is een regel hier met een lijst waren uit `src/lib/winkel/waren`;
 * een zaak met warm eten krijgt een kaart en een toestel. Hoe een zaak eruitziet staat in `vorm/stijl/stijl.ts`.
 * De inrichting van de andere soorten staat in `meubels.ts`.
 */
export const ZAKEN: Record<Winkelsoort, Zaakplan> = {
  supermarkt: { tint: '#0b7fc1', klanten: 5, personeel: 1, glas: 9, poortjes: true },
  kiosk: {
    tint: '#c8322b', klanten: 2, personeel: 1,
    waren: { wand: ['lezen', 'snack'], rug: ETEN, midden: [['snack']], balie: ['snack'], deuren: 5 },
  },
  koffie: { tint: '#1f6f5c', klanten: 4, personeel: 2, glas: 8, cafe: { kaart: ['heet', 'brood'], vitrine: 0.32 } },
  snacks: { tint: '#d9480f', klanten: 2, personeel: 0, ervoor: 'muur', kleinst: { breed: 1, diep: 0.8, hoog: 2.2 } },
  bakker: { tint: '#b5762c', klanten: 3, personeel: 1, cafe: { kaart: ['brood', 'heet'], vitrine: 0.62, wand: ['brood'] } },
  grill: {
    tint: '#d9591c', klanten: 3, personeel: 1, glas: 6,
    eten: { kaart: ['grill'], kop: 'Van de grill', toestel: 'spit', klok: true },
  },
  burger: {
    tint: '#d62300', klanten: 3, personeel: 2, glas: 6,
    eten: { kaart: ['burger'], kop: 'Burgers en friet', toestel: 'bakplaat' },
  },
  winkel: {
    tint: '#5a4a8a', klanten: 2, personeel: 1,
    waren: { wand: ['cadeau', 'lezen'], rug: ETEN, midden: [['cadeau']], balie: ['snack'], deuren: 2 },
  },
  sushi: {
    tint: '#ee7623', klanten: 3, personeel: 2, glas: 6,
    eten: {
      kaart: ['japans'], kop: 'Warm uit de keuken', toestel: 'rijst', koeling: ['sushi', 'drinken'],
    },
  },
  pasta: {
    tint: '#b3202a', klanten: 3, personeel: 2, glas: 6,
    eten: { kaart: ['pasta'], kop: 'Verse pasta', toestel: 'fornuis' },
  },
  perronkiosk: { tint: '#e23218', klanten: 2, personeel: 1, ervoor: 'luik', kleinst: { breed: 2.7, diep: 3, hoog: 2.5 } },
  warenhuis: {
    tint: '#e4001b', klanten: 4, personeel: 2,
    waren: {
      wand: ['huis', 'lezen'], rug: [['huis'], ['huis']], midden: [['huis'], ['huis', 'snack']], balie: ['snack'], deuren: 2,
      kaart: ['worst'],
    },
  },
  drogist: {
    tint: '#0095da', klanten: 3, personeel: 1,
    waren: {
      wand: ['verzorging', 'gezond'], rug: [['gezond'], ['verzorging']], midden: [['verzorging'], ['gezond']], balie: ['gezond'], deuren: 0,
    },
  },
};

export const kleinsteMaat = (soort: Winkelsoort) => ZAKEN[soort].kleinst ?? KLEINST;
