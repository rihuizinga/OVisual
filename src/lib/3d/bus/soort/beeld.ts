import type { Werk } from '../../navigatie/werk';
import type { Rijstand } from '../binnen/ligging';
import { bouwBus, werkBusvormen } from '../model/bouwBus';
import type { Lampnaam } from '../model/lampen';
import type { Bustekst } from '../model/schermen';
import { tramplaats } from '../tram/model/bouwTram';
import type { Voertuigsoort } from './typen';
import type * as THREE from 'three';

/** Het beeld van één voertuig. */
export interface Voertuigbeeld {
  groep: THREE.Group;
  zetOp: (stand: Rijstand) => void;
  /** Hoe ver hij gereden heeft, en hoe ver de voorwielen naar rechts staan. */
  rol: (meters: number, stuur: number) => void;
  /** Per deur hoe ver hij openstaat, van 0 tot 1. */
  zetDeuren: (open: readonly number[]) => void;
  kniel: (deel: number) => void;
  zetLamp: (naam: Lampnaam, sterkte: number) => void;
  toon: (tekst: Bustekst) => void;
  zetAfstand: (meter: number) => void;
  opruimen: () => void;
}

/** De vormen die alle voertuigen van één soort delen. */
export interface Bouwplaats {
  bouw: () => Voertuigbeeld;
  opruimen: () => void;
}

function* busplaats(): Werk<Bouwplaats> {
  const vormen = yield* werkBusvormen();
  return { bouw: () => bouwBus(vormen), opruimen: vormen.opruimen };
}

/** Bouwt de vormen van een soort in kleine hapjes. */
export const BOUWPLAATSEN: Record<Voertuigsoort['naam'], () => Werk<Bouwplaats>> = { bus: busplaats, tram: tramplaats };
