import { expect, test } from 'vitest';
import { maakSpelmeter } from './spelmeter';

type Meter = ReturnType<typeof maakSpelmeter>;
const wacht = (meter: Meter, sec: number) => {
  for (let t = 0; t < sec; t += 0.05) meter.ververs(0.05);
};
/** Drukt zoveel keer een toets in, elke halve seconde een. */
function druk(meter: Meter, keer: number, verschillend = 6) {
  for (let i = 0; i < keer; i++) {
    meter.toets(60 + (i % verschillend));
    wacht(meter, 0.5);
  }
}

test('een liedje tot het einde is altijd af', () => {
  const meter = maakSpelmeter();
  meter.beginLied();
  expect(meter.optreden.speelt()).toBe(true);
  wacht(meter, 5);
  meter.liedAf();
  expect(meter.optreden.slot()).toEqual({ nr: 1, hoe: 'vol' });
  expect(meter.optreden.speelt()).toBe(false);
});

test('wie een liedje afbreekt, krijgt hooguit een voorzichtig klapje, en vlak na het begin niets', () => {
  const [kort, halverwege] = [maakSpelmeter(), maakSpelmeter()];
  for (const [meter, sec] of [[kort, 3], [halverwege, 15]] as const) {
    meter.beginLied();
    wacht(meter, sec);
    meter.stop();
  }
  expect(kort.optreden.slot()).toBeNull();
  expect(halverwege.optreden.slot()).toEqual({ nr: 1, hoe: 'voorzichtig' });
});

test('zelf spelen telt pas als het echt spelen is, en is af als je stopt', () => {
  const meter = maakSpelmeter();
  druk(meter, 3);
  wacht(meter, 4);
  expect(meter.optreden.slot()).toBeNull();
  druk(meter, 40);
  expect(meter.optreden.speelt()).toBe(true);
  expect(meter.optreden.slot()).toBeNull();
  wacht(meter, 3);
  expect(meter.optreden.slot()).toEqual({ nr: 1, hoe: 'vol' });
  expect(meter.optreden.speelt()).toBe(false);
});

test('steeds dezelfde toets is geen muziek, en opstaan sluit je eigen spel af', () => {
  const meter = maakSpelmeter();
  druk(meter, 40, 1);
  meter.stop();
  expect(meter.optreden.slot()).toBeNull();
  druk(meter, 40);
  meter.stop();
  expect(meter.optreden.slot()?.hoe).toBe('vol');
});

test('ligt er een liedje klaar en speel je niets, dan komt er niemand kijken en klapt er niemand', () => {
  const meter = maakSpelmeter();
  meter.beginLied(true);
  wacht(meter, 60);
  expect(meter.optreden.speelt()).toBe(false);
  meter.stop();
  expect(meter.optreden.slot()).toBeNull();
  meter.beginLied(true);
  meter.toets(60);
  expect(meter.optreden.speelt()).toBe(true);
  wacht(meter, 15);
  meter.stop();
  expect(meter.optreden.slot()?.hoe).toBe('voorzichtig');
  // Haal je het einde met te weinig noten raak, dan ook.
  meter.beginLied(true);
  meter.liedAf(false);
  expect(meter.optreden.slot()?.hoe).toBe('voorzichtig');
});
