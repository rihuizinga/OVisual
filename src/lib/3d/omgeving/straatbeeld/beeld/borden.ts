import type { Tekennaam } from './tekens';

/** Breedte en hoogte in meters. De vorm bepaalt ook de omtrek van de plaat. */
export const MATEN = {
  rond: [0.6, 0.6], driehoek: [0.7, 0.62], omgekeerd: [0.7, 0.62], achthoek: [0.66, 0.66], ruit: [0.7, 0.7], vierkant: [0.6, 0.6],
  staand: [0.42, 0.63], liggend: [0.75, 0.5], zone: [0.6, 0.86], zonedeel: [0.6, 0.6],
} as const satisfies Record<string, readonly [breed: number, hoog: number]>;
export type Bordvorm = keyof typeof MATEN;

export type Bordkleur = 'blauw' | 'rood' | 'wit' | 'zwart' | 'geel' | 'grijs';

/** Teken of tekst op het bord. Plek en maat in een vak van 100 bij 100; het midden is 50, 50. */
export interface Deel {
  teken?: Tekennaam;
  tekst?: string;
  kleur: Bordkleur;
  x?: number;
  y?: number;
  maat: number;
  /** In graden, met de klok mee. */
  draai?: number;
  spiegel?: boolean;
}

export interface Tekening {
  vorm: Bordvorm;
  /** Hoe de achtergrond en de rand eruitzien. */
  stijl: 'verbod' | 'waarschuwing' | 'blauw' | 'rood' | 'einde' | 'parkeerverbod' | 'voorrang' | 'kaal';
  delen: readonly Deel[];
  /** Streep erdoor: van rechtsboven naar linksonder bij een einde, andersom bij een verbod. */
  streep?: 'einde' | 'verbod' | 'kruis';
  /** Op een wit zonebord. */
  zone?: 'zone' | 'einde';
  /** Het stuk van een zonebord dat onder een ander stuk zit: zonder het woord erboven. */
  vervolg?: boolean;
}

const op = (vorm: Bordvorm, stijl: Tekening['stijl'], ...delen: Deel[]): Tekening => ({ vorm, stijl, delen });
const wit = (teken: Tekennaam, maat: number, rest: Partial<Deel> = {}): Deel => ({ teken, kleur: 'wit', maat, ...rest });
const zwart = (teken: Tekennaam, maat: number, rest: Partial<Deel> = {}): Deel => ({ teken, kleur: 'zwart', maat, ...rest });
const zeg = (tekst: string, kleur: Bordkleur, maat: number, rest: Partial<Deel> = {}): Deel => ({ tekst, kleur, maat, ...rest });
const verbod = (...delen: Deel[]) => op('rond', 'verbod', ...delen);
const gebod = (...delen: Deel[]) => op('rond', 'blauw', ...delen);
const pasOp = (...delen: Deel[]) => op('driehoek', 'waarschuwing', ...delen);
const parkeer = (...delen: Deel[]) => op('staand', 'blauw', zeg('P', 'wit', 54, { y: 33 }), ...delen);

const TWEE_PIJLEN = [zwart('slankePijl', 30, { x: 40, y: 64, draai: 180 }), zwart('slankePijl', 30, { x: 60, y: 64 })];
const ALLEEN_FIETS = gebod(wit('fiets', 74));
const FIETS_EN_BROMMER = gebod(wit('brommer', 44, { y: 28 }), wit('fiets', 44, { y: 70 }));
const WOONERF = op('vierkant', 'blauw', wit('huis', 62, { y: 48 }));

const VAST: Record<string, Tekening> = {
  B1: op('ruit', 'voorrang'),
  B2: { ...op('ruit', 'voorrang'), streep: 'einde' },
  B3: pasOp(zwart('kruising', 46, { y: 64 })),
  B4: pasOp(zwart('zijweg', 46, { y: 64, spiegel: true })),
  B5: pasOp(zwart('zijweg', 46, { y: 64 })),
  B6: op('omgekeerd', 'waarschuwing'),
  B7: op('achthoek', 'rood', zeg('STOP', 'wit', 32)),
  C1: verbod(),
  C2: op('rond', 'rood', zeg('—', 'wit', 76)),
  C3: op('vierkant', 'blauw', wit('pijl', 84)),
  'C4/R': op('liggend', 'blauw', wit('slankePijl', 60, { draai: 90 })),
  'C4/L': op('liggend', 'blauw', wit('slankePijl', 60, { draai: 270 })),
  C6: verbod(zwart('auto', 56)),
  C7: verbod(zwart('vrachtauto', 62)),
  C7a: verbod(zwart('bus', 60)),
  C10: verbod(zwart('aanhanger', 58)),
  C12: verbod(zwart('auto', 38, { y: 35 }), zwart('motor', 32, { y: 66 })),
  C14: verbod(zwart('fiets', 60)),
  C15: verbod(zwart('brommer', 38, { y: 34 }), zwart('fiets', 38, { y: 67 })),
  C16: verbod(zwart('voetganger', 62)),
  'D2/RO': gebod(wit('pijl', 66, { draai: 135 })),
  'D2/LO': gebod(wit('pijl', 66, { draai: 225 })),
  D3: gebod(wit('slankePijl', 56, { x: 33, y: 54, draai: 215 }), wit('slankePijl', 56, { x: 67, y: 54, draai: 145 })),
  D4: gebod(wit('slankePijl', 76)),
  'D5/R': gebod(wit('afslag', 66)),
  'D5/L': gebod(wit('afslag', 66, { spiegel: true })),
  'D6/R': gebod(wit('rechtdoorOfRechts', 72)),
  'D6/L': gebod(wit('rechtdoorOfRechts', 72, { spiegel: true })),
  E1: { ...op('rond', 'parkeerverbod'), streep: 'verbod' },
  E2: { ...op('rond', 'parkeerverbod'), streep: 'kruis' },
  E3: { ...op('rond', 'parkeerverbod', wit('brommer', 34, { x: 62, y: 36 }), wit('fiets', 34, { x: 37, y: 62 })), streep: 'verbod' },
  E4: op('vierkant', 'blauw', zeg('P', 'wit', 88)),
  E5: parkeer(zeg('taxi', 'wit', 22, { y: 78 })),
  E6: parkeer(wit('rolstoel', 34, { y: 77 })),
  E7: parkeer(wit('lossen', 50, { y: 80 })),
  E8: parkeer(wit('autoOpzij', 46, { y: 78 })),
  E9: parkeer(zeg('vergunning-', 'wit', 10, { y: 72 }), zeg('houders', 'wit', 10, { y: 84 })),
  F5: verbod(zwart('slankePijl', 48, { x: 36, draai: 180 }), { teken: 'slankePijl', kleur: 'rood', x: 64, maat: 48 }),
  F6: op('vierkant', 'blauw', { teken: 'slankePijl', kleur: 'rood', x: 29, maat: 70, draai: 180 }, wit('slankePijl', 70, { x: 70 })),
  F17: gebod(wit('tram', 52, { y: 34 }), wit('bus', 52, { y: 68 })),
  F19: gebod(wit('vrachtauto', 52, { y: 32 }), wit('bus', 52, { y: 68 })),
  G5: WOONERF,
  G6: { ...WOONERF, streep: 'einde' },
  G7: gebod(wit('ouder', 70)),
  G11: ALLEEN_FIETS,
  G12: { ...ALLEEN_FIETS, streep: 'einde' },
  G12a: FIETS_EN_BROMMER,
  G12b: { ...FIETS_EN_BROMMER, streep: 'einde' },
  J5: pasOp(zwart('bocht', 40, { y: 64 })),
  J17: pasOp(zwart('smalBeide', 40, { y: 64 })),
  J18: pasOp(zwart('smalRechts', 40, { y: 64 })),
  J20: pasOp(zwart('slippen', 44, { y: 66 })),
  J21: pasOp(zwart('kinderen', 44, { y: 66 })),
  J24: pasOp(zwart('fietser', 42, { y: 65 })),
  J29: pasOp(...TWEE_PIJLEN),
  J37: pasOp(zwart('uitroep', 44, { y: 63 })),
  J38: pasOp(zwart('drempel', 48, { y: 64 })),
  L2: op('vierkant', 'blauw', zeg('▲', 'wit', 88, { y: 50 }), zwart('voetganger', 40, { y: 57 })),
  L8: op('staand', 'blauw', wit('doodlopend', 72, { y: 52 }), zeg('▬', 'rood', 40, { y: 20 })),
};

/** Borden met een getal erop: snelheid, maten en gewicht. Zonder getal tekenen we ze niet. */
const MET_WAARDE: Record<string, (waarde: string) => Tekening> = {
  A1: (waarde) => verbod(zeg(waarde, 'zwart', 50)),
  A2: (waarde) => ({ ...op('rond', 'einde', zeg(waarde, 'grijs', 56)), streep: 'einde' }),
  C17: (waarde) => verbod(zeg(`${waarde} m`, 'zwart', 30, { y: 42 }), zwart('slankePijl', 30, { x: 38, y: 66, draai: 270 }),
    zwart('slankePijl', 30, { x: 62, y: 66, draai: 90 })),
  C18: (waarde) => verbod(zeg(`${waarde} m`, 'zwart', 26), zeg('▶', 'zwart', 18, { x: 18 }), zeg('◀', 'zwart', 18, { x: 82 })),
  C19: (waarde) => verbod(zeg(`${waarde} m`, 'zwart', 28), zeg('▼', 'zwart', 18, { y: 21 }), zeg('▲', 'zwart', 18, { y: 80 })),
  C21: (waarde) => verbod(zeg(`${waarde} t`, 'zwart', 32)),
};
const GETAL = /^\d{1,3}([.,]\d)?$/;

/** Achter een zonebord dat vastzit aan het zonebord erboven. */
export const VERVOLG = '+';

/** Hoe een bord eruitziet, bijvoorbeeld bij `A1/30/zone`. `null` als we het niet zeker weten: dan komt het bord er niet. */
export function tekeningVan(beeld: string): Tekening | null {
  if (beeld.endsWith(VERVOLG)) {
    const heel = tekeningVan(beeld.slice(0, -VERVOLG.length));
    return heel?.zone ? { ...heel, vervolg: true } : null;
  }
  const zone = beeld.endsWith('/zone') ? 'zone' : beeld.endsWith('/einde') ? 'einde' : undefined;
  const kern = zone ? beeld.slice(0, -zone.length - 1) : beeld;
  const [code = '', waarde = ''] = kern.split('/');
  const maak = Object.hasOwn(MET_WAARDE, code) ? MET_WAARDE[code] : undefined;
  const tekening = maak ? (GETAL.test(waarde) ? maak(waarde.replace('.', ',')) : null) : Object.hasOwn(VAST, kern) ? VAST[kern]! : null;
  if (!tekening || !zone) return tekening;
  // Het einde van een snelheidszone is hetzelfde zonebord als het begin, met strepen erdoor.
  const rest = code === 'A2' ? MET_WAARDE.A1!(waarde) : tekening;
  return { ...rest, zone: code === 'A2' ? 'einde' : zone };
}

export const isTekenbaar = (beeld: string): boolean => tekeningVan(beeld) !== null;

/** De vorm van de plaat: een zone staat altijd op een wit rechtop bord. */
export const plaatvorm = ({ vorm, zone, vervolg }: Tekening): Bordvorm => (zone ? (vervolg ? 'zonedeel' : 'zone') : vorm);
