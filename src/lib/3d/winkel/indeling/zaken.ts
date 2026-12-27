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
}

/** Wat er achter de toonbank staat om op te koken. */
export type Toestel = 'spit' | 'bakplaat' | 'rijst' | 'fornuis';

/** Een zaak met een zithoek, waar het personeel je eten maakt van de kaart. */
export interface Eethuis {
  kaart: readonly Schapsoort[];
  /** Wat er boven het menubord staat. */
  kop: string;
  toestel: Toestel;
  /** Kleuren van de stoelen, om en om. */
  stoelen: readonly [string, string];
  /** Wat je zelf uit de koeling pakt, per deur; anders is er één deur met drinken. */
  koeling?: readonly Schapsoort[];
  /** Een grote klok boven de bank. */
  klok?: boolean;
}

interface Zaakplan {
  /** Huiskleur als het station er geen weet. */
  tint: string;
  klanten: number;
  personeel: number;
  kleinst?: { breed: number; diep: number; hoog: number };
  waren?: Assortiment;
  eten?: Eethuis;
  /** Kleur van de tegels op de achterwand en van de lampenkappen. */
  tegels?: string;
  kap?: string;
}

/** Kleiner past er niets werkends in; anders zou de inrichting door de wanden steken. */
const KLEINST = { breed: 3, diep: 3, hoog: 2.4 };
const ETEN: Assortiment['rug'] = [['brood', 'fruit'], ['snack']];

/**
 * Alle soorten winkels bij elkaar. Een nieuwe winkel met schappen is een regel hier met een lijst waren uit `src/lib/winkel/waren`;
 * een zaak met warm eten krijgt een kaart en een toestel.
 * De inrichting van de andere soorten staat in `meubels.ts`.
 */
export const ZAKEN: Record<Winkelsoort, Zaakplan> = {
  supermarkt: { tint: '#0b7fc1', klanten: 5, personeel: 1 },
  kiosk: {
    tint: '#c8322b', klanten: 2, personeel: 1,
    waren: { wand: ['lezen', 'snack'], rug: ETEN, midden: [['snack']], balie: ['snack'], deuren: 5 },
  },
  koffie: { tint: '#1f6f5c', klanten: 4, personeel: 2, tegels: '#3f6b5c', kap: '#2f3a35' },
  snacks: { tint: '#d9480f', klanten: 2, personeel: 0, kleinst: { breed: 1, diep: 0.8, hoog: 2.2 } },
  bakker: { tint: '#b5762c', klanten: 3, personeel: 1 },
  grill: {
    tint: '#d9591c', klanten: 3, personeel: 1, tegels: '#e6ded0', kap: '#26282b',
    eten: { kaart: ['grill'], kop: 'Van de grill', toestel: 'spit', stoelen: ['#e0701e', '#26282b'], klok: true },
  },
  burger: {
    tint: '#d62300', klanten: 3, personeel: 1, tegels: '#f1e4cf', kap: '#7a2415',
    eten: { kaart: ['burger'], kop: 'Burgers en friet', toestel: 'bakplaat', stoelen: ['#8f2c1e', '#c98a35'] },
  },
  winkel: {
    tint: '#5a4a8a', klanten: 2, personeel: 1,
    waren: { wand: ['cadeau', 'lezen'], rug: ETEN, midden: [['cadeau']], balie: ['snack'], deuren: 2 },
  },
  sushi: {
    tint: '#ee7623', klanten: 3, personeel: 1, tegels: '#e9e6e0', kap: '#24272b',
    eten: {
      kaart: ['japans'], kop: 'Warm uit de keuken', toestel: 'rijst', stoelen: ['#24272b', '#c8651f'], koeling: ['sushi', 'drinken'],
    },
  },
  pasta: {
    tint: '#b3202a', klanten: 3, personeel: 1, tegels: '#efe6d3', kap: '#3f5a3c',
    eten: { kaart: ['pasta'], kop: 'Verse pasta', toestel: 'fornuis', stoelen: ['#7d1f26', '#4a5f3f'] },
  },
  perronkiosk: { tint: '#e23218', klanten: 2, personeel: 1, kleinst: { breed: 2.7, diep: 3, hoog: 2.5 } },
  drogist: {
    tint: '#0095da', klanten: 3, personeel: 1,
    waren: {
      wand: ['verzorging', 'gezond'], rug: [['gezond'], ['verzorging']], midden: [['verzorging'], ['gezond']], balie: ['gezond'], deuren: 0,
    },
  },
};

export const kleinsteMaat = (soort: Winkelsoort) => ZAKEN[soort].kleinst ?? KLEINST;
