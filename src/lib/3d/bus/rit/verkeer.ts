import type { Plaats } from '../../wereld/typen';
import { naarBus, type Rijstand } from '../binnen/ligging';
import type { Voertuigsoort } from '../soort/typen';
import type { Busweg } from '../weg/busweg';

/** Zo ver kijkt de chauffeur vooruit, in stapjes. */
const [VOORUIT_M, STAP_M] = [26, 1];
/** Wie op het perron langs de rand staat, staat net niet in de weg. */
const NAAST_M = 0.09;
const HOOG_M = 1.6;
const GEEN = Infinity;

export interface Anderebus {
  stand: Rijstand;
  soort: Voertuigsoort;
  /** Een oudere bus gaat voor, behalve als je hem tegenkomt terwijl je achter hem rijdt. */
  gaatVoor: boolean;
}

/** Zoveel meter weg is er vrij voor de neus, tot de eerste mens of bus. */
export function vrijeRuimte(
  weg: Busweg, neusLangs: number, { stand: eigen, soort: { half } }: Pick<Anderebus, 'stand' | 'soort'>, mensen: readonly Plaats[],
  bussen: readonly Anderebus[],
): number {
  const dichtbij = mensen.filter(({ x, y, z }) =>
    Math.abs(y - weg.y) < HOOG_M && Math.hypot(x - eigen.x, z - eigen.z) < VOORUIT_M + 3);
  const inWeg = bussen.filter(({ stand, gaatVoor }) => gaatVoor || Math.cos(stand.hoek - eigen.hoek) > 0.5);
  if (dichtbij.length === 0 && inWeg.length === 0) return GEEN;
  for (let ver = 0.3; ver < VOORUIT_M; ver += STAP_M) {
    const { x, z, dx, dz } = weg.plekOp(neusLangs + ver);
    for (const mens of dichtbij) {
      const [mx, mz] = [mens.x - x, mens.z - z];
      if (Math.abs(mx * dx + mz * dz) <= STAP_M && Math.abs(mz * dx - mx * dz) < half + NAAST_M) return ver;
    }
    for (const { stand, soort } of inWeg) {
      const plek = naarBus(stand, { x, y: weg.y, z });
      if (Math.abs(plek.x) < half + soort.half && plek.z > -0.5 && plek.z < soort.lang + 0.5) return ver;
    }
  }
  return GEEN;
}
