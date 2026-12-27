import { KOPGEBOUWEN, type Kopgebouw } from './algemeen/kophal/gebouw';
import type { Plattegrond } from '@/services/ov/types';
import { isOndergronds } from './lagen';

/** Wat een station herkenbaar maakt. De plek van sporen en perrons komt uit de kaart; dit gaat alleen over de aankleding. */
export interface Identiteit {
  /** Naam op de gevel; de kaart kent hem niet. */
  naam?: string;
  perronvloer: 'terrazzo' | 'tegels';
  /** Kleur van de natuursteen in de hal. */
  halvloer: string;
  /** Grotere platen (1 is 90 bij 45 centimeter) en gladder dan gewoon. */
  halplaten?: { maat: number; ruw: number; verschil?: number };
  /** Tint van de geleidelijnen, waar die niet gewoon wit zijn. */
  geleide?: readonly [number, number, number];
  /** Kleur van de grote wanden. */
  wand: string;
  /** Tegelkleur van accentwanden, of het mozaïek van gebroken tegels in Delft. */
  accentwand: string;
  /** Kleur van kolommen en staal. */
  staal: string;
  kolom: 'rond' | 'vork' | 'boom' | 'vierkant';
  /** Kopstation: de grote kap op de kaart is het dak van een hal voor de koppen van de perrons. */
  kophal?: Kopgebouw;
  dak: 'plat' | 'vlinder' | 'boog' | 'golf' | 'lamellen';
  dakkleur: string;
  /** Kleurtemperatuur en kracht van de lampen. */
  lamp: string;
}

const GEWOON: Identiteit = {
  perronvloer: 'tegels',
  halvloer: '#b9b6ae',
  wand: '#a9a59b',
  accentwand: '#d9d4c6',
  staal: '#59636b',
  kolom: 'rond',
  dak: 'vlinder',
  dakkleur: '#d4d7d6',
  lamp: '#fff0d4',
};

/** Alleen de grote lijnen, uit wat algemeen bekend is over deze gebouwen; maten en kleuren zijn een schatting. */
const BEKEND: Record<string, Partial<Identiteit>> = {
  DT: {
    perronvloer: 'terrazzo',
    // Warm donkergrijs met bijna witte geleidelijnen, op foto's van de eigenaar. Zie docs/stations/delft.md.
    halvloer: '#53524f',
    geleide: [1.12, 1.16, 1.2],
    halplaten: { maat: 1.6, ruw: 0.5, verschil: 0.5 },
    wand: '#2d3136',
    accentwand: 'mozaiek',
    staal: '#c9ced2',
    kolom: 'rond',
    dak: 'lamellen',
    dakkleur: '#c8ced3',
    lamp: '#fff1da',
  },
  // Golvend wit dak op slanke kolommen.
  UT: {
    naam: 'Utrecht Centraal',
    kolom: 'boom',
    dak: 'golf',
    dakkleur: '#eceae4',
    staal: '#e2e0da',
    halvloer: '#c2beb4',
    accentwand: '#e8e4da',
  },
  // Stalen boogkappen uit de negentiende eeuw en baksteen.
  ASD: { kolom: 'vork', dak: 'boog', dakkleur: '#8d9792', staal: '#3f5148', accentwand: '#a5563c', halvloer: '#b5aa98' },
  // Open dak met glas, hout en roestvast staal.
  RTD: { kolom: 'vork', dak: 'plat', dakkleur: '#d3ab7c', staal: '#c5cacd', halvloer: '#a9a39a', accentwand: '#b48455' },
  // Gebouw uit het eind van de negentiende eeuw; de kleuren binnen zijn een schatting.
  GV: { naam: 'Den Haag HS', wand: '#ded8c8', staal: '#3d4a44', halvloer: '#aca496' },
  // Hoog glazen dak met ruitvormig patroon op witte kolommen.
  GVC: {
    naam: 'Den Haag Centraal',
    kophal: KOPGEBOUWEN.GVC!,
    kolom: 'boom',
    dak: 'plat',
    dakkleur: '#e4e9ea',
    staal: '#eef0f0',
    halvloer: '#a8a59f',
    accentwand: '#e6e2d8',
  },
  // Laag, licht en glad onder de luchthaven.
  SHL: {
    kolom: 'vierkant',
    dak: 'lamellen',
    wand: '#c9ccc9',
    dakkleur: '#dfe3e4',
    staal: '#d3d7d9',
    halvloer: '#8f959a',
    accentwand: '#dfe3e6',
  },
};

/** Kiest een aankleding: bekend station, anders afgeleid uit de kaart. */
export function kiesIdentiteit(code: string, plattegrond: Plattegrond): Identiteit {
  const bekend = BEKEND[code];
  if (bekend) return { ...GEWOON, ...bekend };
  if (isOndergronds(plattegrond)) return { ...GEWOON, dak: 'lamellen', kolom: 'vierkant', wand: '#8d9092' };
  const perrons = plattegrond.perrons.filter(({ soort }) => soort === 'trein').length;
  if (perrons <= 2) return { ...GEWOON, dak: 'plat', staal: '#4b5a55' };
  return { ...GEWOON, dak: perrons >= 5 ? 'golf' : 'vlinder' };
}
