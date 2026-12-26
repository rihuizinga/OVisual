import { expect, test, vi } from 'vitest';
import type { Ingepakt } from '../pakIn';
import type { Tegelvorm } from '../typen';
import { maakPloeg, type Klus } from './ploeg';
import type { Pandrekenaar } from './rekenaar';

/** Een rekenaar die pas klaar is als de test het zegt. */
function maakNep() {
  const bezig: { naam: string; klaar: () => void }[] = [];
  const rekenaar: Pandrekenaar = {
    verwerk: (tegel) => new Promise((af) => bezig.push({ naam: tegel as unknown as string, klaar: () => af({} as Ingepakt) })),
    zetFoto: vi.fn(async () => {}), zetBuurt: vi.fn(), stop: vi.fn(),
  };
  return { bezig, rekenaar };
}
const klus = (naam: string, ver: number, nieuw = true): Klus => ({ lees: () => naam as unknown as Tegelvorm, ver: () => ver, nieuw });
const even = () => new Promise((klaar) => setTimeout(klaar));

test('wat er nog niet staat gaat voor, en daarvan het dichtste bij', async () => {
  const { bezig, rekenaar } = maakNep();
  const ploeg = maakPloeg([rekenaar]);
  const klussen = [klus('kleur dichtbij', 1, false), klus('ver', 300), klus('dichtbij', 5), klus('kleur ver', 90, false)];
  klussen.forEach((een) => void ploeg.verwerk(een));
  for (let i = 0; i < 4; i++) {
    await even();
    bezig.at(-1)!.klaar();
  }
  expect(bezig.map(({ naam }) => naam)).toEqual(['dichtbij', 'ver', 'kleur dichtbij', 'kleur ver']);
});

test('twee rekenaars werken tegelijk, en elk krijgt één tegel per keer', async () => {
  const [a, b] = [maakNep(), maakNep()];
  const ploeg = maakPloeg([a.rekenaar, b.rekenaar]);
  for (let i = 0; i < 5; i++) void ploeg.verwerk(klus(`${i}`, i));
  await even();
  expect([a.bezig.length, b.bezig.length]).toEqual([1, 1]);
  a.bezig[0]!.klaar();
  await even();
  expect([a.bezig.length, b.bezig.length]).toEqual([2, 1]);
});

test('een lege tegel houdt niemand op, en na stoppen krijgt elke wachtende antwoord', async () => {
  const { rekenaar } = maakNep();
  const ploeg = maakPloeg([rekenaar]);
  expect(await ploeg.verwerk({ ...klus('leeg', 0), lees: () => null })).toBeNull();
  void ploeg.verwerk(klus('bezig', 0));
  const wacht = ploeg.verwerk(klus('wacht', 9));
  await even();
  ploeg.stop();
  expect(await wacht).toBeNull();
  expect(rekenaar.stop).toHaveBeenCalled();
  expect(await ploeg.verwerk(klus('te laat', 1))).toBeNull();
});
