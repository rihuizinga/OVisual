import type { Plaats, Zitplek } from '../../wereld/typen';
import { hoekIn, naarBus, naarWereld } from '../binnen/ligging';
import type { Buszitplek } from '../binnen/loopdeel';
import { deurenAan, type Voertuigsoort } from '../soort/typen';
import type { RijdendeBus } from './bus';

type Stoel = Zitplek & { gang: Plaats };

/** Hoe ver dit punt van het voertuig is, in het platte vlak. */
export function afstandTot({ stand, soort: { half, lang } }: RijdendeBus, punt: Plaats): number {
  const { x, z } = naarBus(stand(), punt);
  return Math.hypot(Math.max(0, Math.abs(x) - half), Math.max(0, -z, z - lang));
}

/** Vrije zitplekken in het voertuig waar je in bent, ook als het rijdt. `los` zijn de stoelen op de vaste vloer van deze soort. */
export function stoelenIn(bus: RijdendeBus | null, los: (soort: Voertuigsoort) => readonly Buszitplek[]): Stoel[] {
  if (!bus) return [];
  if (!bus.los()) return [...bus.zitplekken()];
  const stand = bus.stand();
  return los(bus.soort).filter((_, i) => !bus.bezet.has(i)).map((stoel) =>
    ({ ...stoel, ...naarWereld(stand, stoel), hoek: hoekIn(stand, stoel.z) + stoel.hoek, gang: naarWereld(stand, stoel.gang) }));
}

/** In de cabine van de chauffeur, met een handbreed erbij zodat je niet door de wand kijkt. */
const inCabine = ({ x, z }: Plaats, { cabines }: Voertuigsoort) =>
  cabines.some(({ rechts, van, tot }) => x < rechts + 0.12 && z > van - 0.12 && z < tot + 0.12);

/** Zit de camera buiten het voertuig waar je in bent, of juist in een voertuig waar je naast staat? */
export function isDicht(bussen: readonly RijdendeBus[], eigen: RijdendeBus | null, plek: Plaats): boolean {
  if (eigen) {
    const [{ binnen, lang, plafond }, { x, y, z }] = [eigen.soort, naarBus(eigen.stand(), plek)];
    return inCabine({ x, y, z }, eigen.soort) || Math.abs(x) > binnen - 0.12 || z < 0.45 || z > lang - 0.3 || y > plafond - 0.08;
  }
  return bussen.some((een) => {
    const [{ half, lang, dak }, { x, y, z }] = [een.soort, naarBus(een.stand(), plek)];
    return Math.abs(x) < half + 0.1 && z > -0.1 && z < lang + 0.1 && y > 0 && y < dak;
  });
}

/** Waar je op de stoep staat als je bij de volgende halte uitstapt; is er geen volgende, dan bij de laatste. */
export function uitstapplek({ rijweg: { weg, kanten }, soort, rit: { stop, fase } }: RijdendeBus): Plaats {
  const halte = Math.min(fase === 'staat' ? stop + 1 : stop, weg.stops.length - 1);
  const kant = kanten[halte]!;
  const { van, tot } = deurenAan(soort, kant)[0]!;
  return naarWereld(soort.standOp(weg, weg.stops[halte]!), { x: kant * (soort.half + 0.7), y: -weg.y, z: (van + tot) / 2 });
}

/** Waar je binnen heen kunt lopen: een zitplaats en de deuren. */
export function plekkenIn(bus: RijdendeBus | null, stoelen: readonly Stoel[], ik: Plaats, gaZitten: () => void) {
  if (!bus) return [];
  const [{ naam: wat, vloer, deurnamen }, kant] = [bus.soort, bus.kant()];
  const deuren = deurenAan(bus.soort, kant);
  const bij = (naam: string, i: number) => {
    const z = (deuren[i]!.van + deuren[i]!.tot) / 2;
    const plek = { ...naarWereld(bus.stand(), { x: kant * 0.35, y: vloer, z }), hoek: hoekIn(bus.stand(), z) + (kant * Math.PI) / 2 };
    return { id: `${wat}-deur-${i}`, naam, plekken: [plek] };
  };
  const ver = ({ gang: { x, z } }: Stoel) => Math.hypot(x - ik.x, z - ik.z);
  const vrij = [...stoelen].sort((a, b) => ver(a) - ver(b)).slice(0, 1);
  const zitten = vrij.map(({ gang, hoek }) => ({ id: `${wat}-stoel`, naam: 'Een zitplaats', plekken: [{ ...gang, hoek }], na: gaZitten }));
  return [{ kop: `In de ${wat}`, bestemmingen: [...zitten, ...deurnamen.map(bij)] }];
}
