import { expect, test } from 'vitest';
import { STIL } from '../../wereld/bediening';
import { maakFietsen } from '../bezit/fietsen';
import { bewaarFiets, leesFiets, type Opslag } from '../bezit/opslag';
import { bouwStalling } from '../stalling/bouwStalling';
import { plaatsStalling } from '../stalling/plaatsStalling';
import { maakToeval } from '../toeval';
import type { Rijdbaar } from '../typen';

const SEC = 1 / 20;
const straat: Rijdbaar = () => ({ soort: 'straat', hoogte: 0 });

function maakOpslag(): Opslag {
  const vak = new Map<string, string>();
  return {
    getItem: (naam) => vak.get(naam) ?? null,
    setItem: (naam, tekst) => void vak.set(naam, tekst),
    removeItem: (naam) => void vak.delete(naam),
  };
}

const maak = (opslag: Opslag) => maakFietsen({
  station: 'DT', stalling: null, rijdbaar: straat, loopbaar: (plek) => plek, opslag, begin: { x: 0, y: 0, z: 0, hoek: 0 },
});
const plaats = (opslag: Opslag) => leesFiets(opslag)?.plaats as { station: string; stand: { x: number; z: number } } | undefined;

test('ga je weg uit de wereld met je fiets in de hand, dan staat hij daar als je terugkomt', () => {
  const opslag = maakOpslag();
  const eerst = maak(opslag);
  const fiets = eerst.eigen()!;
  fiets.ververs(SEC, STIL, { x: 0.5, y: 0, z: 0 });
  fiets.pak();
  // Korter dan de vijf tellen waarna de plek vanzelf wordt bewaard.
  for (let t = 0; t < 4; t += SEC) fiets.ververs(SEC, { vooruit: 1, opzij: 0, rennen: false }, fiets.stand());
  const { x, z } = fiets.stand();
  expect(Math.hypot(x, z)).toBeGreaterThan(3);
  eerst.opruimen();
  expect(plaats(opslag)).toMatchObject({ station: 'DT' });
  expect(plaats(opslag)!.stand.x).toBeCloseTo(x, 3);
  expect(plaats(opslag)!.stand.z).toBeCloseTo(z, 3);
  const weer = maak(opslag).eigen()!;
  expect(weer.bestuurt()).toBe(false);
  expect(weer.groep.position.x).toBeCloseTo(x, 3);
  expect(weer.groep.position.z).toBeCloseTo(z, 3);
});

test('heb je de fiets niet bij je, dan verandert weggaan niets', () => {
  const opslag = maakOpslag();
  const fietsen = maak(opslag);
  fietsen.eigen()!.ververs(SEC, STIL, { x: 9, y: 0, z: 9 });
  fietsen.opruimen();
  expect(leesFiets(opslag)).toBeNull();
});

test('bestaat het rek van je fiets niet meer, dan staat dezelfde fiets in een ander rek', () => {
  const opslag = maakOpslag();
  bewaarFiets({ type: 'stadsfiets', kleur: '#123456', opSlot: true, plaats: { station: 'DT', rek: 'Z 999' } }, opslag);
  const stalling = plaatsStalling(
    bouwStalling({ breed: 12, diep: 20, hoog: 3, toeval: maakToeval(1), bezetting: 0.8 }), { x: 0, y: 0, z: 0, hoek: 0 });
  const fietsen = maakFietsen({ station: 'DT', stalling, rijdbaar: straat, loopbaar: (plek) => plek, opslag });
  const { x, y, z } = fietsen.eigen()!.groep.position;
  expect(stalling.stalling.plekken.some((plek) => {
    const daar = stalling.naarWereld(plek.stand);
    return Math.hypot(daar.x - x, daar.z - z) < 1.5 && Math.abs(daar.y - y) < 1;
  })).toBe(true);
});
