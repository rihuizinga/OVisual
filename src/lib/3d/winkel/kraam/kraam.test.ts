import { expect, test } from 'vitest';
import { maakKraam } from './kraam';

const PLEK = { x: 40, y: 2, z: -12, hoek: 1.1 };

function open(past = Infinity) {
  const gekregen: string[] = [];
  const kraam = maakKraam({
    id: 'kraam-1', naam: 'Bakkerskraam', plek: PLEK, waren: ['stroopwafel', 'krentenbol'], tasruimte: () => past,
    bijGekocht: (_, producten) => gekregen.push(...producten),
  });
  const [toonbank] = kraam.bedienbaar;
  const kan = () => toonbank!.handelingen().map(({ id }) => id);
  const wacht = (sec: number, ik = toonbank!.sta!()) => {
    for (let i = 0; i < sec * 10; i++) kraam.ververs(ik, 0.1);
  };
  const doe = (id: string, sec = 1) => {
    toonbank!.handelingen().find((een) => een.id === id)!.doe();
    wacht(sec);
  };
  return { kraam, toonbank: toonbank!, gekregen, kan, doe, wacht };
}

test('aan een kraam kies je iets, betaal je en krijg je het aangereikt', () => {
  const { kraam, kan, doe, wacht, gekregen } = open();
  wacht(1);
  expect(kan()).toEqual(['bestel-stroopwafel', 'bestel-krentenbol']);
  doe('bestel-stroopwafel');
  doe('afrekenen');
  for (const knop of ['tas-nee', 'pas']) if (kan().includes(knop)) doe(knop, 3);
  expect(gekregen).toEqual([]);
  expect(kraam.pakt()).toBe('stroopwafel');
  wacht(5);
  expect(kraam.geeft()).toBe('stroopwafel');
  doe('pak');
  expect(gekregen).toEqual(['stroopwafel']);
  expect(kraam.geeft()).toBeNull();
});

test('je staat voor de tafel, met je gezicht ernaartoe', () => {
  const { x, y, z, hoek } = open().toonbank.sta!();
  expect(Math.hypot(x - PLEK.x, z - PLEK.z)).toBeCloseTo(0.42);
  expect(y).toBe(PLEK.y);
  expect(Math.sin(hoek) * (PLEK.x - x) - Math.cos(hoek) * (PLEK.z - z)).toBeCloseTo(0.42);
});

test('je kijkt naar de tafel als je kiest en als je iets aanpakt', () => {
  for (const { sta, plek } of open().kraam.bedienbaar) {
    const [{ x, z, hoek }, ding] = [sta!(), plek()];
    const [dx, dz] = [ding.x - x, ding.z - z];
    // Recht vooruit, en niet achter je.
    expect(Math.sin(hoek) * dx - Math.cos(hoek) * dz).toBeGreaterThan(0.4);
    expect(Math.abs(Math.cos(hoek) * dx + Math.sin(hoek) * dz)).toBeLessThan(0.1);
  }
});

test('is er iemand voor je, dan wacht je op je beurt', () => {
  const { kraam, kan, wacht, toonbank } = open();
  kraam.staat.rij.sluitAan('ander');
  wacht(1);
  expect(kan()).not.toContain('bestel-stroopwafel');
  expect(toonbank.reden!()).toContain('voor je');
});

test('sluit de markt terwijl je wacht, dan krijg je mee wat je al betaalde', () => {
  const { kraam, kan, doe, gekregen } = open();
  doe('bestel-stroopwafel');
  doe('afrekenen');
  for (const knop of ['tas-nee', 'pas']) if (kan().includes(knop)) doe(knop, 3);
  kraam.zetOpen(false);
  expect(gekregen).toEqual(['stroopwafel']);
  expect(kan()).toEqual([]);
  kraam.zetOpen(true);
  expect(kan()).toContain('bestel-stroopwafel');
});

test('loop je weg zonder te betalen, dan houd je niets in je hand', () => {
  const { kraam, doe, wacht, gekregen } = open();
  doe('bestel-stroopwafel');
  wacht(1, { ...PLEK, x: PLEK.x + 9 });
  expect(kraam.staat.dingen('ik')).toEqual([]);
  expect(gekregen).toEqual([]);
});

test('bij elke stap ligt wat je aanwijst voor je, zodat je je niet omdraait', () => {
  const { kraam, kan, doe, wacht } = open();
  wacht(1);
  const kijkGoed = () => {
    for (const ding of kraam.bedienbaar) {
      const [plek, sta] = [ding.plek(), ding.sta!()];
      expect(Math.cos(Math.atan2(plek.x - sta.x, sta.z - plek.z) - sta.hoek), ding.id).toBeGreaterThan(0.95);
    }
  };
  kijkGoed();
  for (const knop of ['bestel-stroopwafel', 'afrekenen', 'tas-nee', 'pas']) {
    if (kan().includes(knop)) doe(knop, 3);
    kijkGoed();
  }
  wacht(5);
  kijkGoed();
});
