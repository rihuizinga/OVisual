import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { OPNAMES } from '../../src/lib/3d/geluid/omroep/zinsdelen.ts';
import { ROEP, ROEPGESPREK } from '../../src/lib/3d/geluid/stem/bezetting.ts';
import { leesPak, regelnaam } from '../../src/lib/3d/geluid/stem/pak.ts';

// Komt er een stukje bij in de lijst, spreek dan het bestand opnieuw in; anders valt die zin stil terug op het toestel.
test('alle stukjes van de omroep zijn ingesproken', () => {
  const pak = leesPak(new Uint8Array(readFileSync('public/stemmen/omroep.stem')).buffer)!;
  expect(OPNAMES.filter(({ naam }) => !pak.zoek(regelnaam('laag', naam))).map(({ naam }) => naam)).toEqual([]);
});

test('de roep bij de poortjes is ingesproken', () => {
  const pak = leesPak(new Uint8Array(readFileSync(`public/stemmen/${ROEPGESPREK}.stem`)).buffer)!;
  expect(pak.zoek(regelnaam('laag', ROEP))?.duur).toBeGreaterThan(0.5);
});
