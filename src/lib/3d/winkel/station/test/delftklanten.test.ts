import { afterEach, expect, test, vi } from 'vitest';
import type { Plaats } from '../../../wereld/typen';
import { maakWegzoeker } from '../../mensen/wegzoeker';
import { maakDelft, MIDDAG, zetKlok, type Delft } from './delfthulp';
import { AH, winkel } from './koophulp';

let delft: Delft;
const RUIM = 60_000;

function open(tijd: string, zaad?: number, drukte?: number) {
  zetKlok(tijd);
  return (delft = maakDelft(zaad, drukte));
}
afterEach(() => {
  delft.opruimen();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('klanten komen uit het station, gaan de winkel in en lopen weer weg', { timeout: RUIM }, () => {
  const { winkels, navigatie, loop, wacht, station } = open(MIDDAG);
  loop(station.plekken.find(({ id }) => id === AH)!);
  const { binnen } = winkel(delft, 'AH to go').plekken;
  const ver = ({ x, z }: Plaats) => Math.hypot(x - binnen.x, z - binnen.z);
  const [weg, erbij] = [new Set<string>(), new Set<string>()];
  for (let sec = 0; sec < 240; sec++) {
    wacht(1);
    for (const { id, soort, houding } of winkels.mensen()) {
      expect(navigatie.vloerBij(houding), `${id} staat niet op de vloer`).not.toBeNull();
      if (soort !== 'klant' || !id.startsWith(AH)) continue;
      if (ver(houding) > 12) weg.add(id);
      else if (ver(houding) < 2) erbij.add(id);
    }
  }
  expect([...weg].filter((id) => erbij.has(id)).length).toBeGreaterThan(2);
});

test.each([5, 8])('nooit staat iemand buiten een vloer, ook niet als het poortje dichtgaat (toeval %i)', { timeout: RUIM }, (zaad) => {
  const { winkels, navigatie, loop, wacht, station } = open(MIDDAG, zaad, 1);
  loop(station.plekken.find(({ id }) => id === AH)!);
  const mis: string[] = [];
  for (let keer = 0; keer < 900; keer++) {
    wacht(0.1);
    for (const { id, bezigheid, houding } of winkels.mensen()) if (!navigatie.vloerBij(houding)) mis.push(`${id} ${bezigheid}`);
  }
  expect(mis).toEqual([]);
});

test('midden in het poortje vindt een klant altijd de weg naar buiten', { timeout: RUIM }, () => {
  const { winkels, navigatie, station } = open(MIDDAG);
  const ingang = winkels.vloeren().find(({ id }) => id === `${AH}-winkel-ingang`)!;
  const midden = (as: 0 | 1) => ingang.vlak.reduce((som, punt) => som + punt[as], 0) / ingang.vlak.length;
  const plek = { x: midden(0), y: ingang.hoogte(midden(0), midden(1)), z: midden(1) };
  const straat = station.plekken.find(({ soort }) => soort === 'ingang')!;
  let weg: Plaats[] | null = null;
  maakWegzoeker({ ...navigatie, vraagRoute: undefined }).zoek(plek, straat, (route) => void (weg = route));
  expect(navigatie.vloerBij(plek)?.id).toBe(ingang.id);
  expect(weg).not.toBeNull();
});

test.each([4, 11])('klanten checken in en uit, en blijven niet voor een dicht poortje staan (toeval %i)', { timeout: 2 * RUIM }, (zaad) => {
  zetKlok(MIDDAG);
  delft = maakDelft(zaad, 1, false, true);
  const { station, winkels, wacht, zetNeer } = delft;
  zetNeer(station.plekken.find(({ id }) => id === AH)!);
  const gangen = { in: 0, uit: 0, geweigerd: 0 };
  station.poorten!.luister((wat) => void gangen[wat]++);
  const stil = new Map<string, { plek: Plaats; sec: number }>();
  let langst = 0;
  for (let sec = 0; sec < 400; sec++) {
    wacht(1);
    for (const { id, bezigheid, houding: { x, y, z } } of winkels.mensen()) {
      const vorige = stil.get(id);
      const zelfde = bezigheid === 'weglopen' && vorige && Math.hypot(vorige.plek.x - x, vorige.plek.z - z) < 0.3;
      stil.set(id, zelfde ? { ...vorige, sec: vorige.sec + 1 } : { plek: { x, y, z }, sec: 0 });
      langst = Math.max(langst, stil.get(id)!.sec);
    }
  }
  expect(gangen.in).toBeGreaterThan(3);
  expect(gangen.uit).toBeGreaterThan(3);
  expect(gangen.geweigerd).toBe(0);
  expect(langst).toBeLessThan(25);
});
