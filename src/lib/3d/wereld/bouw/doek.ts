import { maakToneel } from '@/lib/3d/omgeving/toneel';
import type { Punt } from '@/lib/3d/spoor/spoorpad';
import { maakAarde, type Stationsplek } from '@/lib/3d/wereld/aarde/aarde';
import { OPEN_LUCHT, type Ruimte } from '@/lib/3d/wereld/plaats/ruimte';
import type { Stationsplaats } from '@/lib/3d/wereld/plaats/stationsplaats';
import { inRolstoel } from '@/lib/3d/personage/opslag';
import { maakLanding } from '@/lib/3d/wereld/laden/landing';
import { maakSpeler } from '@/lib/3d/wereld/speler';
import type { Plaats } from '@/lib/3d/wereld/typen';
import { houdMidden } from '../spel/beeldvak';
import { maakIk } from '../spel/ik';
import { maakKijker } from '../spel/kijker';
import { maakWereldgeluid } from '../spel/klank';
import type { Opruimlijst } from './opruimlijst';

export type Doekopties = NonNullable<Parameters<typeof maakToneel>[1]>;

/** Wat het beeld moet weten van het station waar je nu bent. */
export interface Hier {
  /** Waar de camera niet doorheen mag. */
  ruimte: () => Ruimte;
  /** De omtrek van de lift waar je in staat. */
  inLift: (ik: Plaats) => readonly Punt[] | null;
  /** Het midden van de wereld is verlegd. */
  schuif: (dx: number, dz: number) => void;
}

export const plekOpKaart = ({ midden, spoorvrij, wereld: { gaten, vervangt } }: Stationsplaats): Stationsplek =>
  ({ midden, gaten, vervangt, spoorvrij });

export function maakLeegToneel(canvas: HTMLCanvasElement, opties: Doekopties) {
  const toneel = maakToneel(canvas, opties);
  toneel.bediening.enabled = false;
  toneel.zetOndergronds(true);
  return toneel;
}

/** Alles wat bij jou hoort en met je meereist: het beeld, de grond onder je, je personage, je camera en het geluid. */
export function maakDoek(toneel: ReturnType<typeof maakLeegToneel>, station: Stationsplaats, { bewaar }: Opruimlijst) {
  bewaar(houdMidden(toneel.renderer.domElement, toneel.camera, toneel.vraagBeeld));
  let hier: Hier | null = null;
  const aarde = bewaar(maakAarde(toneel, plekOpKaart(station), (dx, dz) => {
    hier?.schuif(dx, dz);
    kijker.richtLicht();
  }));
  const kijker = maakKijker(toneel, () => hier?.ruimte() ?? OPEN_LUCHT, (ik) => hier?.inLift(ik) ?? null);
  kijker.kijk.hoek = station.begin.hoek;
  const speler = maakSpeler(station.begin);
  speler.zetRolstoel(inRolstoel());
  return {
    toneel, aarde, kijker, speler,
    /** De eerste keer kom je uit de lucht. */
    landing: maakLanding({ kijker, speler }),
    ik: bewaar(maakIk(toneel.scene)),
    geluid: bewaar(maakWereldgeluid()),
    /** Vanaf nu ben je in dit station. */
    zetHier: (nieuw: Hier) => void (hier = nieuw),
  };
}

export type Doek = ReturnType<typeof maakDoek>;
