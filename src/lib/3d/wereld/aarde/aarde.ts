import type { Coordinaat } from '@/services/ov/types';
import { laadGebouwen, type Gebouwen } from '../../omgeving/gebouwen';
import type { Toneel } from '../../omgeving/toneel';
import type { Punt } from '../../spoor/spoorpad';
import { maakProjectie, maakTerugprojectie } from '../../spoor/wereld';
import type { Buitenspullen } from '../../omgeving/spullen';
import type { Hindernis, Plaats } from '../typen';
import type { Grond } from '../../../wegen/grond';
import { maakStratenlegger } from './straten';
import { laadGrondlaag, WIJD_M, type Grondlaag } from './grondlaag';

const VERSCHUIF_NA_M = 700;

/** Wat een station van de grond en de gebouwen op de kaart verandert. */
export interface Stationsplek {
  midden: Coordinaat;
  /** Openingen in de straat. */
  gaten: Punt[][];
  /** Gebouwen die het station zelf tekent. */
  vervangt: Punt[][];
}

const middenVan = (vlak: readonly Punt[]): Punt =>
  [vlak.reduce((som, [x]) => som + x, 0) / vlak.length, vlak.reduce((som, [, z]) => som + z, 0) / vlak.length];

interface Weergave {
  lampen: number;
  /** Hoe grof ver weg mag zijn, in beeldpunten; hoger tekent minder. */
  grof: number;
}

interface Laag {
  grond: Grondlaag;
  gebouwen: Gebouwen;
}

/** Haalt grond en gebouwen rond een plek; bij een station staat het eigen gebouw er al. */
function laadLaag(toneel: Toneel, plek: Coordinaat | Stationsplek, { lampen, grof }: Weergave): Laag {
  const station = 'midden' in plek ? plek : null;
  const midden = station?.midden ?? (plek as Coordinaat);
  const grond = laadGrondlaag(midden, station?.gaten ?? null, toneel.vraagBeeld);
  const eigen = station?.vervangt.map(middenVan) ?? [];
  const gebouwen = laadGebouwen({ midden, luchtfoto: grond.foto, fotomaat: WIJD_M * 2, spoorpunten: () => eigen, perrons: [], toneel });
  gebouwen.toonHal(eigen.length === 0);
  gebouwen.zetLampen(lampen);
  gebouwen.tegels.errorTarget = grof;
  return { grond, gebouwen };
}

function ruimLaagOp({ grond, gebouwen }: Laag) {
  grond.opruimen();
  gebouwen.tegels.group.removeFromParent();
  gebouwen.opruimen();
}

/** Hoe gebouwen en straten eruitzien, ook voor de gebouwen die later nog komen. */
function maakGebouwknoppen(hoe: Weergave, laag: () => Laag, straten: ReturnType<typeof maakStratenlegger>) {
  return {
    /** Plaatsen op de straatbanken vlak bij jou. */
    zitplekken: (ik: Plaats) => straten.zitplekken(laag().grond, ik),
    /** Diep onder de grond zie je geen gebouwen en bomen; dan hoeven ze ook niet getekend te worden. */
    toonGebouwen(aan: boolean) {
      laag().gebouwen.tegels.group.visible = laag().grond.groep.visible = aan;
    },
    zetGrofheid(punten: number) {
      laag().gebouwen.tegels.errorTarget = hoe.grof = punten;
    },
    zetLampen(sterkte: number) {
      laag().gebouwen.zetLampen((hoe.lampen = sterkte));
      straten.zetLampen(laag().grond, sterkte);
    },
  };
}

const verschuiving = (oud: Coordinaat, nieuw: Coordinaat): Punt => maakProjectie(nieuw)([oud.lat, oud.lng]);

/**
 * Grond en gebouwen, overal in Nederland. Alles staat in meters rond een midden dat meeschuift, want ver van nul
 * worden getallen onnauwkeurig en gaat het beeld trillen. Is er een station, dan ligt het midden precies daar.
 */
export function maakAarde(toneel: Toneel, begin: Coordinaat | Stationsplek, bijVerschuiving: (dx: number, dz: number) => void) {
  const { scene, vraagBeeld } = toneel;
  const hoe: Weergave = { lampen: 0, grof: 24 };
  let gestopt = false;
  const straten = maakStratenlegger(vraagBeeld);
  const laad = (plek: Coordinaat | Stationsplek) => straten.metStraten(laadLaag(toneel, plek, hoe), plek);
  let nu = laad(begin);
  let onderweg: Grondlaag | null = null;
  scene.add(nu.grond.groep, nu.gebouwen.tegels.group);

  function wisselGrond(grond: Grondlaag) {
    const oud = nu.grond;
    nu.grond = grond;
    onderweg = null;
    scene.add(grond.groep);
    nu.gebouwen.verplaats(grond.midden, grond.foto);
    oud.opruimen();
    bijVerschuiving(...verschuiving(oud.midden, grond.midden));
  }

  return {
    midden: () => nu.grond.midden,
    /** Eerste foto binnen? Dan is er iets te zien. */
    klaar: () => nu.grond.klaar,
    ververs(waar: Plaats, camera: Plaats) {
      straten.volg(nu.grond, [waar.x, waar.z], camera);
      if (nu.gebouwen.tegels.group.visible) nu.gebouwen.ververs();
    },
    /** Echte straten rond dit station, nu en elke keer dat je er terugkomt. */
    zetKaart(kaart: Grond, station: Stationsplek) {
      straten.zetKaart(kaart);
      if (nu.grond.midden === station.midden) straten.leg(nu.grond, station);
    },
    ...maakGebouwknoppen(hoe, () => nu, straten),
    /** Bomen en straatmeubilair; `bijHindernissen` hoort één keer waar je omheen moet. */
    zetSpullen: (plekken: Buitenspullen, bijHindernissen: (hindernissen: Hindernis[]) => void) =>
      straten.zetSpullen(nu.grond, plekken, bijHindernissen),
    /** Schuift het midden mee als je ver weg vliegt; eerst de foto, dan pas de sprong, zodat je er niets van ziet. */
    volg(x: number, z: number) {
      if (onderweg || Math.hypot(x, z) < VERSCHUIF_NA_M) return;
      const grond = laadGrondlaag(maakTerugprojectie(nu.grond.midden)([x, z]), null, vraagBeeld);
      onderweg = grond;
      void grond.klaar.then(() => {
        if (onderweg === grond && !gestopt) wisselGrond(grond);
      });
    },
    /** Legt het midden op een station, of ergens anders in het land. */
    async ga(plek: Coordinaat | Stationsplek, meteen = false) {
      onderweg?.opruimen();
      onderweg = null;
      const nieuw = laad(plek);
      if (!meteen) await nieuw.grond.klaar;
      if (gestopt) return ruimLaagOp(nieuw);
      const oud = nu;
      nu = nieuw;
      scene.add(nieuw.grond.groep, nieuw.gebouwen.tegels.group);
      ruimLaagOp(oud);
      bijVerschuiving(...verschuiving(oud.grond.midden, nieuw.grond.midden));
      vraagBeeld();
    },
    opruimen() {
      gestopt = true;
      onderweg?.opruimen();
      ruimLaagOp(nu);
    },
  };
}

export type Aarde = ReturnType<typeof maakAarde>;
