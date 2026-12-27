import { expect, it, vi } from 'vitest';
import type { Punt } from '../../spoor/spoorpad';
import type { Plaats, Vloer } from '../typen';
import { maakVerreWeg } from './verreweg';

const p = (x: number, z = 0): Plaats => ({ x, y: 0, z });
const recht = (van: Plaats, naar: Plaats): Plaats[] => [van, naar];
const lijnVan = (van: Punt, naar: Punt): Punt[] => {
  const n = Math.max(1, Math.round(Math.hypot(naar[0] - van[0], naar[1] - van[1]) / 2));
  return Array.from({ length: n + 1 }, (_, i) => [van[0] + ((naar[0] - van[0]) * i) / n, van[1] + ((naar[1] - van[1]) * i) / n]);
};

const rechtstreeks = {
  zoekWeg: async (van: Plaats, naar: Plaats) => recht(van, naar),
  zoek: async (van: Punt, naar: Punt) => lijnVan(van, naar),
};

function maak(anders: Partial<typeof rechtstreeks> = {}) {
  const { zoekWeg, zoek } = { ...rechtstreeks, ...anders };
  const blokkeer = vi.fn<(punten: readonly Punt[]) => void>();
  const vraag = maakVerreWeg({
    zoekWeg: zoekWeg as never, overzicht: { zoek, blokkeer }, begin: p(0), thuis: ({ x }) => Math.abs(x) < 100,
    vloerBij: ({ x }) => ({ soort: 'straat', id: `stoep:${x}`, hoogte: () => 0 }) as unknown as Vloer,
    ligt: async () => {}, bereikbaar: () => true,
  });
  return { vraag, blokkeer };
}

it('loopt een lange weg in stukken van hoogstens zeventig meter, tot je er bent', async () => {
  let tocht = await maak().vraag(p(200), p(600));
  const punten = [tocht!.route[0]!.x];
  for (let i = 0; tocht && i < 30; i++) {
    expect(tocht.route.at(-1)!.x - tocht.route[0]!.x).toBeLessThanOrEqual(70);
    expect(tocht.route[0]!.x).toBe(punten.at(-1));
    punten.push(tocht.route.at(-1)!.x);
    if (!tocht.verder) break;
    tocht = await tocht.verder();
  }
  expect(punten.at(-1)).toBe(600);
});

it('zoekt een andere straat als de grove kaart over het water wil, en doet niet alsof stilstaan verder komen is', async () => {
  // Naar het oosten ligt een gracht: de precieze weg erheen is veel te lang. Via het zuiden kan het wel.
  const zoekWeg = async (van: Plaats, naar: Plaats) =>
    (naar.x > van.x + 1 && naar.z === 0 ? [van, p(van.x, 300), naar] : recht(van, naar));
  let dicht = false;
  const zoek = async (van: Punt, naar: Punt): Promise<Punt[]> =>
    (dicht ? [...lijnVan(van, [van[0], 50]), ...lijnVan([van[0], 50], naar)] : lijnVan(van, naar));
  const { vraag, blokkeer } = maak({ zoekWeg, zoek });
  blokkeer.mockImplementation(() => void (dicht = true));
  const tocht = await vraag(p(200), p(600));
  expect(blokkeer).toHaveBeenCalledOnce();
  expect(tocht!.route.at(-1)!.z).toBeGreaterThan(20);
});

it('loopt geen doodlopende kade in, en meldt waar die ophoudt in plaats van waar je staat', async () => {
  // Bij x = 240 houdt de kade op.
  const zoekWeg = async (van: Plaats, naar: Plaats) => (naar.x > 240 && naar.z === 0 ? null : recht(van, naar));
  let dicht = false;
  const zoek = async (van: Punt, naar: Punt): Promise<Punt[]> =>
    (dicht ? [...lijnVan(van, [van[0], 50]), ...lijnVan([van[0], 50], naar)] : lijnVan(van, naar));
  const { vraag, blokkeer } = maak({ zoekWeg: zoekWeg as never, zoek });
  blokkeer.mockImplementation(() => void (dicht = true));
  const tocht = await vraag(p(200), p(600));
  expect(blokkeer.mock.calls).toEqual([[[[240, 0], [242, 0]]]]);
  expect(tocht!.route.at(-1)!.z).toBeGreaterThan(20);
});

it('loopt om als het doel vlakbij is maar niet rechtstreeks te bereiken', async () => {
  const zoekWeg = async (van: Plaats, naar: Plaats) => (van.z === 0 && naar.x > 210 ? null : recht(van, naar));
  let dicht = false;
  const zoek = async (van: Punt, naar: Punt): Promise<Punt[]> =>
    (dicht ? [...lijnVan(van, [van[0], 80]), ...lijnVan([van[0], 80], naar)] : lijnVan(van, naar));
  const { vraag, blokkeer } = maak({ zoekWeg: zoekWeg as never, zoek });
  blokkeer.mockImplementation(() => void (dicht = true));
  expect((await vraag(p(200), p(240)))!.route.at(-1)!.z).toBeGreaterThan(20);
});

it('zegt dat er geen weg is als elke straat doodloopt', async () => {
  const { vraag, blokkeer } = maak({ zoekWeg: (async () => null) as never });
  expect(await vraag(p(200), p(600))).toBeNull();
  expect(blokkeer.mock.calls.length).toBeGreaterThan(3);
});
