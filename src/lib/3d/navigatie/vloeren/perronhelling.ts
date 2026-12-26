import { PERRON_Y } from '../../spoor/wereld';
import type { Werk } from '../werk';
import { verdicht, type Punt3 } from './stroken';

/** Een pad van de straat naar een perron op straathoogte loopt over deze afstand omhoog. */
const HELLING_M = 8;

const sleutel = ([x, , z]: Punt3) => `${x.toFixed(2)}/${z.toFixed(2)}`;

/**
 * Tilt straatpaden op waar ze een perron op lopen. Dat ze het perron raken staat op de kaart; de helling zelf is een benadering.
 * De afstand telt over de paden, zodat een pad dat alleen langs het perron loopt gewoon op straat blijft.
 */
export function* metPerronhelling(
  paden: readonly (readonly Punt3[])[], opPerron: (x: number, z: number) => boolean,
): Werk<Punt3[][]> {
  const dicht = paden.map(verdicht);
  const ver = new Map<string, number>();
  const buren = new Map<string, { naar: string; meters: number }[]>();
  const verbind = (van: string, naar: string, meters: number) => buren.set(van, [...(buren.get(van) ?? []), { naar, meters }]);
  for (const lijn of dicht) {
    yield;
    lijn.forEach((punt, i) => {
      if (opPerron(punt[0], punt[2])) ver.set(sleutel(punt), 0);
      if (i === 0) return;
      const vorige = lijn[i - 1]!;
      const meters = Math.hypot(punt[0] - vorige[0], punt[2] - vorige[2]);
      verbind(sleutel(vorige), sleutel(punt), meters);
      verbind(sleutel(punt), sleutel(vorige), meters);
    });
  }
  const rij = [...ver.keys()];
  for (const hier of rij) {
    for (const { naar, meters } of buren.get(hier) ?? []) {
      const nieuw = ver.get(hier)! + meters;
      if (nieuw >= (ver.get(naar) ?? HELLING_M)) continue;
      ver.set(naar, nieuw);
      rij.push(naar);
    }
  }
  yield;
  return dicht.map((lijn) => lijn.map((punt): Punt3 => {
    const afstand = ver.get(sleutel(punt));
    return afstand === undefined ? punt : [punt[0], punt[1] + PERRON_Y * (1 - afstand / HELLING_M), punt[2]];
  }));
}
