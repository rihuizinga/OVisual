import type { Vloersteen } from '../../../materiaal/soorten';
import type { Winkelsoort } from '../../indeling/typen';

type Kleurdeel = readonly [rood: number, groen: number, blauw: number];
export type Prentnaam = 'kopje' | 'polder' | 'aar' | 'golf' | 'burger' | 'tomaat';

/** Hoe een zaak er van binnen uitziet. Alles wat hier niet per zaak staat, komt uit `GEWOON`. */
export interface Stijl {
  /** Toonbank, schappen, banken en het hout tegen de wanden. */
  hout: string;
  /** Rand onder het plafond; zonder kleur is die van hetzelfde hout. */
  band: string | null;
  muur: string;
  tegels: { vorm: 'liggend' | 'staand' | 'vierkant'; kleur: string };
  /** Voorkant van de toonbank; zonder eigen voorkant is het hout. */
  toonbank: { vorm: 'tegels' | 'latten' | 'schubben' | 'lappen'; kleur: string } | null;
  blad: string;
  lamp: { vorm: 'kegel' | 'lampion' | 'koepel'; kleur: string };
  prenten: readonly Prentnaam[];
  /** Schort van wie er werkt; zonder kleur is dat de huiskleur van de zaak. */
  schort: string | null;
  /** Stoelen, om en om; zonder kleur zijn ze van hout. */
  stoelen: readonly [string, string] | null;
  /** Vloer, met de kleur van de tegels om en om; zonder eigen vloer is het hout of terrazzo. */
  vloer: { soort: Vloersteen; helder: number; tegels: readonly [Kleurdeel, Kleurdeel] } | null;
}

const GEWOON: Stijl = {
  hout: '#d5b387', band: null, muur: '#efece5', tegels: { vorm: 'liggend', kleur: '#d5c5ab' }, toonbank: null, blad: '#e8e5df',
  lamp: { vorm: 'kegel', kleur: '#a9835c' }, prenten: ['kopje', 'polder', 'aar'], schort: null, stoelen: null, vloer: null,
};

const STIJLEN: Partial<Record<Winkelsoort, Partial<Stijl>>> = {
  koffie: { tegels: { vorm: 'liggend', kleur: '#3f6b5c' }, lamp: { vorm: 'kegel', kleur: '#2f3a35' } },
  grill: {
    tegels: { vorm: 'liggend', kleur: '#e6ded0' }, lamp: { vorm: 'kegel', kleur: '#26282b' }, stoelen: ['#e0701e', '#e9e7e2'],
    toonbank: { vorm: 'lappen', kleur: '#c9b89a' },
    vloer: { soort: 'terrazzo', helder: 1.7, tegels: [[0.94, 0.95, 0.97], [0.9, 0.91, 0.93]] },
  },
  burger: {
    hout: '#b9753f', band: '#a83a22', muur: '#f3e2c4', tegels: { vorm: 'liggend', kleur: '#f1e4cf' },
    toonbank: { vorm: 'tegels', kleur: '#a8321f' }, lamp: { vorm: 'kegel', kleur: '#a83a22' }, prenten: ['burger', 'polder', 'aar'],
    schort: '#8f2418', stoelen: ['#8f2c1e', '#c98a35'],
    vloer: { soort: 'terrazzo', helder: 1.6, tegels: [[1, 0.95, 0.85], [0.42, 0.16, 0.11]] },
  },
  sushi: {
    hout: '#4a4038', band: '#d96a20', muur: '#e9e2d6', tegels: { vorm: 'staand', kleur: '#4d565a' },
    toonbank: { vorm: 'latten', kleur: '#d9a870' }, blad: '#2f3335', lamp: { vorm: 'lampion', kleur: '#ffd9a6' }, prenten: ['golf'],
    schort: '#24272b', stoelen: ['#24272b', '#c8651f'],
    vloer: { soort: 'natuursteenDonker', helder: 2.6, tegels: [[1, 1, 1], [0.92, 0.92, 0.94]] },
  },
  pasta: {
    hout: '#c08f5a', band: '#56704c', muur: '#f0dfc0', tegels: { vorm: 'vierkant', kleur: '#e9dcc0' },
    toonbank: { vorm: 'schubben', kleur: '#5d7a52' }, lamp: { vorm: 'koepel', kleur: '#9c2b27' }, prenten: ['tomaat', 'aar'],
    schort: '#4a5f3f', stoelen: ['#7d1f26', '#4a5f3f'],
    vloer: { soort: 'terrazzo', helder: 1.6, tegels: [[0.86, 0.46, 0.3], [0.76, 0.38, 0.24]] },
  },
  warenhuis: {
    hout: '#e8d3ae', band: '#d5001a', muur: '#f7f5f0',
    vloer: { soort: 'terrazzo', helder: 1.8, tegels: [[1, 0.98, 0.95], [1, 0.98, 0.95]] },
  },
  drogist: {
    hout: '#f1f5f7', band: '#0095da', muur: '#e4f1f8',
    vloer: { soort: 'terrazzo', helder: 1.8, tegels: [[0.98, 1, 1.02], [0.9, 0.97, 1.03]] },
  },
};

/** `huis` is de huiskleur van de zaak. */
export const schortkleur = (soort: Winkelsoort | null | undefined, huis: string) => (soort && STIJLEN[soort]?.schort) || huis;

export const stijlVan = (soort: Winkelsoort): Stijl => ({ ...GEWOON, ...STIJLEN[soort] });
