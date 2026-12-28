import { expect, it } from 'vitest';
import type { Straatstuk } from '../../navigatie';
import type { Vloer } from '../typen';
import { maakOmstraat, ROND_M, WEG_M } from './omstraat';

/** Een straat van een kilometer, in stukken van twintig meter. */
const stukken = Array.from({ length: 50 }, (_, i): Straatstuk => ({
  kader: [i * 20, i * 20 + 20, 0, 5], stoep: true, maak: () => [{ id: `stoep:ver${i}` } as Vloer],
}));

function maak() {
  const ligt = new Set<string>();
  const omstraat = maakOmstraat({
    voegToe: ({ vloeren }) => {
      vloeren.forEach(({ id }) => ligt.add(id));
      return () => vloeren.forEach(({ id }) => ligt.delete(id));
    },
  }, stukken);
  const ga = (x: number) => {
    for (let i = 0; i < 100; i++) omstraat.werk({ x, y: 0, z: 0 }, 50);
  };
  return { ligt, omstraat, ga };
}

it('legt alleen straat om je heen, en ruimt achter je op', () => {
  const { ligt, omstraat, ga } = maak();
  expect(omstraat.klaar()).toBe(false);
  ga(0);
  expect(omstraat.klaar()).toBe(true);
  expect(ligt.has('stoep:ver0') && ligt.has('stoep:ver7')).toBe(true);
  expect(ligt.has('stoep:ver8')).toBe(false);
  let meest = 0;
  for (let x = 0; x <= 1000; x += 7) {
    ga(x);
    meest = Math.max(meest, ligt.size);
    expect(ligt.has(`stoep:ver${Math.min(49, Math.floor(x / 20))}`)).toBe(true);
  }
  expect(ligt.has('stoep:ver0')).toBe(false);
  expect(meest).toBeLessThanOrEqual((ROND_M + WEG_M) / 20 + 3);
});

it('ligt er weer als je terugkomt, en niets dubbel', () => {
  const { ligt, omstraat, ga } = maak();
  [0, 900, 0].forEach(ga);
  expect(ligt.has('stoep:ver0')).toBe(true);
  expect(omstraat.aantal()).toBe(ligt.size);
});

it('komt er een stuk stad bij terwijl je stilstaat, dan ligt het er ook onder je', () => {
  const { ligt, ga } = maak();
  ga(0);
  const nieuw: Straatstuk = { kader: [0, 20, 5, 10], stoep: true, maak: () => [{ id: 'stoep:aanbouw' } as Vloer] };
  stukken.push(nieuw);
  ga(0);
  stukken.pop();
  expect(ligt.has('stoep:aanbouw')).toBe(true);
});

it('loop je terug voordat het opruimen klaar is, dan blijft de straat onder je liggen', () => {
  const { ligt, omstraat, ga } = maak();
  ga(0);
  // Een trage telefoon: er is tijd om te kiezen, maar niet om op te ruimen.
  omstraat.werk({ x: 400, y: 0, z: 0 }, 0);
  ga(20);
  for (let nr = 0; nr < 8; nr++) expect(ligt.has(`stoep:ver${nr}`), `stuk ${nr}`).toBe(true);
});
