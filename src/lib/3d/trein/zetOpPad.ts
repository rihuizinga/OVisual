import type * as THREE from 'three';
import { maakPadzoeker, middenVanTrein, type PadPlek, type Punt, type Spoorpad } from '../spoor/spoorpad';
import { SPOOR_Y } from '../spoor/wereld';
import { plaatsTrein, type GeladenTrein } from './bouwTrein';
import { maakBochtlegger } from './treinGeometrie';

export interface TreinOpPad {
  groep: THREE.Group;
  /** Loopt van voor naar achter langs de trein. */
  plekOp: (langs: number) => PadPlek;
  midden: number;
  lengte: number;
}

/** Zet de trein op de stopplek, met de neus richting het doel. */
export function zetOpPad(trein: GeladenTrein, pad: Spoorpad, doel: Punt | null): TreinOpPad {
  const midden = middenVanTrein(pad, trein.lengte);
  const { dx, dz, x, z } = maakPadzoeker(pad.punten)(midden);
  // Het pad loopt van voor naar achter, dus keer om als het doel vooruit ligt.
  const omkeren = doel !== null && (doel[0] - x) * dx + (doel[1] - z) * dz > 0;
  const plekOp = maakPadzoeker(omkeren ? [...pad.punten].reverse() : pad.punten);
  const langs = omkeren ? pad.lengte - midden : midden;
  const groep = plaatsTrein(trein, maakBochtlegger(plekOp, SPOOR_Y), langs - trein.lengte / 2);
  return { groep, plekOp, midden: langs, lengte: trein.lengte };
}
