import type { Coordinaat } from '@/services/ov/types';
import { laadGebouwen, type Gebouwen } from '../../omgeving/gebouwen';
import type { Toneel } from '../../omgeving/toneel';
import type { Punt } from '../../spoor/spoorpad';
import type { Spoorvrij } from './spoorvrij';
import { laadGrondlaag, WIJD_M, type Grondlaag } from './grondlaag';

/** Wat een station van de grond en de gebouwen op de kaart verandert. */
export interface Stationsplek {
  midden: Coordinaat;
  /** Openingen in de straat. */
  gaten: Punt[][];
  /** Gebouwen die het station zelf tekent. */
  vervangt: Punt[][];
  /** Ruimtes vlak onder de straat; de straat zelf blijft erboven dicht. */
  onder?: Punt[][];
  /** Hier staat geen gebouw in de weg, omdat er treinen rijden. */
  spoorvrij?: Spoorvrij;
}

const middenVan = (vlak: readonly Punt[]): Punt =>
  [vlak.reduce((som, [x]) => som + x, 0) / vlak.length, vlak.reduce((som, [, z]) => som + z, 0) / vlak.length];

export interface Weergave {
  lampen: number;
  /** Hoe grof ver weg mag zijn, in beeldpunten; hoger tekent minder. */
  grof: number;
}

export interface Laag {
  grond: Grondlaag;
  gebouwen: Gebouwen;
}

/** Haalt grond en gebouwen rond een plek; bij een station staat het eigen gebouw er al. */
export function laadLaag(toneel: Toneel, plek: Coordinaat | Stationsplek, { lampen, grof }: Weergave): Laag {
  const station = 'midden' in plek ? plek : null;
  const midden = station?.midden ?? (plek as Coordinaat);
  const grond = laadGrondlaag(midden, station?.gaten ?? null, toneel.vraagBeeld);
  const eigen = [...(station?.vervangt.map(middenVan) ?? []), ...(station?.spoorvrij?.punten ?? [])];
  const perrons = station?.spoorvrij?.perrons ?? [];
  const gebouwen = laadGebouwen({
    midden, luchtfoto: grond.foto, fotomaat: WIJD_M * 2, spoorpunten: () => eigen, vast: true, perrons, toneel,
  });
  gebouwen.toonHal(eigen.length === 0);
  gebouwen.zetLampen(lampen);
  gebouwen.tegels.errorTarget = grof;
  return { grond, gebouwen };
}

export function ruimLaagOp({ grond, gebouwen }: Laag) {
  grond.opruimen();
  gebouwen.tegels.group.removeFromParent();
  gebouwen.opruimen();
}
