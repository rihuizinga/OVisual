import { expect, test } from 'vitest';
import { leesUiterlijk, STANDAARD } from '@/lib/3d/personage/uiterlijk';
import { willekeurigUiterlijk } from '@/lib/3d/personage/willekeurig';
import { ONDERDELEN } from './onderdelen';

const GROEPEN = ONDERDELEN.flatMap(({ groepen }) => groepen);

test('elke keuze is daarna ook gekozen, blijft bewaard en verandert het oude personage niet', () => {
  const eerst = JSON.stringify(STANDAARD);
  for (const { titel, opties } of GROEPEN) {
    for (const optie of opties) {
      const nieuw = optie.kies(STANDAARD);
      expect(opties.filter(({ gekozen }) => gekozen(nieuw)), titel).toEqual([optie]);
      expect(leesUiterlijk(JSON.parse(JSON.stringify(nieuw)))).toEqual(nieuw);
    }
  }
  expect(JSON.stringify(STANDAARD)).toBe(eerst);
});

test('elke groep en elke keuze heeft een eigen naam', () => {
  expect(new Set(GROEPEN.map(({ titel }) => titel)).size).toBe(GROEPEN.length);
  for (const { opties } of GROEPEN) expect(new Set(opties.map(({ naam }) => naam)).size).toBe(opties.length);
});

test('wat niet past, komt niet in beeld', () => {
  const doek = structuredClone(STANDAARD);
  doek.haar.soort = 'hoofddoek';
  doek.kleding.boven.soort = 'jurk';
  const titels = GROEPEN.filter(({ telt }) => telt(doek)).map(({ titel }) => titel);
  for (const wel of ['Kapsel', 'Kleur hoofddoek']) expect(titels).toContain(wel);
  for (const weg of ['Haarkleur', 'Op je hoofd', 'Sjaal', 'Broek of rok']) expect(titels).not.toContain(weg);
});

test('bij een verrassing is op elke vraag een antwoord gekozen', () => {
  let getal = 7;
  const toeval = () => (getal = (getal * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 60; i++) {
    const u = willekeurigUiterlijk(toeval, { feest: null });
    for (const { titel, opties, metKleuren, telt } of GROEPEN) {
      if (!metKleuren && telt(u)) expect(opties.some(({ gekozen }) => gekozen(u)), titel).toBe(true);
    }
  }
});

test('het eerste personage heeft op elke vraag al een antwoord, ook bij de kleuren', () => {
  for (const { titel, opties } of GROEPEN) expect(opties.some(({ gekozen }) => gekozen(STANDAARD)), titel).toBe(true);
});
