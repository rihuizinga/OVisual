import { expect, test, vi } from 'vitest';
import type { Loopwensen, Navigatie, Plaats, Vloer } from '../typen';
import { STIL } from '../bediening';
import { ONBEKENDE_HELLING } from '../rolstoel/rijden';
import { maakSpeler } from '../speler';
import { maakActies } from './acties';
import type { Bestemming } from './bestemmingen';
import type { Wereldbouw } from './bouwWereld';

const navigatie = {
  voegToe: () => () => undefined, vloerBij: () => null, route: (_: Plaats, naar: Plaats) => [naar],
  stap: ({ x, y, z }: Plaats, dx: number, dz: number) => ({ x: x + dx, y, z: z + dz }),
} as Navigatie;

/** Een speler op een leeg plein; een weg zoeken duurt tot je `vind` aanroept. */
function opzet(vloer: Partial<Vloer> | null = null) {
  const hier = { ...navigatie, vloerBij: () => vloer as Vloer | null };
  const speler = maakSpeler({ x: 0, y: 0, z: 0, hoek: 0 });
  const wachtend: (() => void)[] = [];
  const zoekTocht = (_: Plaats, naar: Plaats) => new Promise((klaar) => wachtend.push(() => klaar({ route: [naar], verder: null })));
  const bijBericht = vi.fn();
  const acties = maakActies({
    speler, station: { navigatie: hier, straat: { zoekTocht } }, halte: { binnen: () => false }, fiets: { heeft: () => false },
    auto: { rijdt: () => false },
    zitten: { staOp: () => {} }, kijker: {},
  } as unknown as Wereldbouw, { bijBericht, bijSprong: () => {} });
  const speel = (sec: number) => {
    for (let t = 0; t < sec; t += 0.05) {
      speler.ververs(0.05, STIL, 0, 5, { navigatie, landing: () => null, zweefhoogte: 5 });
      acties.wandeling.ververs(STIL);
    }
  };
  const vind = async () => {
    wachtend.shift()!();
    await new Promise((klaar) => setTimeout(klaar));
  };
  return { speler, acties, speel, vind, bijBericht };
}

test('tik je op Instappen terwijl je nog naar de trein loopt, dan stap je ook echt in', async () => {
  const { speler, acties, speel, vind, bijBericht } = opzet();
  acties.loopEnDoe({ x: 10, y: 0, z: 0, hoek: 0 }, 'de deur', () => {});
  await vind();
  speel(0.7);
  expect(speler.onderweg()).toBe(true);
  const erin = vi.fn();
  acties.loopEnDoe({ x: 10, y: 0, z: 5, hoek: 0 }, 'de trein', erin);
  // Het zoeken duurt een halve seconde; zolang blijf je staan.
  speel(0.5);
  await vind();
  speel(4);
  expect(erin).toHaveBeenCalledOnce();
  expect(bijBericht).not.toHaveBeenCalled();
});

test('ga je zelf lopen terwijl er een weg wordt gezocht, dan gaat jouw stuur voor', async () => {
  const { speler, acties, speel, vind } = opzet();
  acties.loopEnDoe({ x: 10, y: 0, z: 0, hoek: 0 }, 'de deur', () => {});
  speler.ververs(0.5, { opzij: 0, vooruit: 1, rennen: false }, 0, 5, { navigatie, landing: () => null, zweefhoogte: 5 });
  await vind();
  speel(0.1);
  expect(speler.onderweg()).toBe(false);
});

test('na een tik draait je personage meteen naar het doel, en het loopt pas als de weg er is', async () => {
  const { speler, acties, speel, vind } = opzet();
  acties.loopEnDoe({ x: 10, y: 0, z: 0, hoek: 0 }, 'de deur', () => {});
  speel(0.2);
  // Het doel ligt een kwartslag naar rechts; na een vijfde tel ben je zichtbaar onderweg daarheen.
  expect(speler.stand().hoek).toBeGreaterThan(0.6);
  speel(2);
  expect(speler.stand().hoek).toBeCloseTo(Math.PI / 2, 1);
  expect(speler.stand()).toMatchObject({ x: 0, z: 0 });
  await vind();
  speel(0.5);
  expect(speler.stand().x).toBeGreaterThan(1);
});

test('weten we niet hoe steil het is, dan hoor je dat in een rolstoel één keer', async () => {
  const helling = { id: 'grond', hoogte: (x: number) => x * 0.03 };
  const wat = async (geschat: true | undefined, rolstoel: boolean) => {
    const { speler, acties, vind, bijBericht } = opzet({ ...helling, geschat });
    speler.zetRolstoel(rolstoel);
    acties.loopNaar({ naam: 'de fontein', plekken: [{ x: 10, y: 0.3, z: 0, hoek: 0 }] } as unknown as Bestemming, false);
    await vind();
    return bijBericht.mock.calls.flat();
  };
  expect(await wat(true, true)).toEqual([`Je rijdt naar: de fontein. ${ONBEKENDE_HELLING}`]);
  expect(await wat(undefined, true)).toEqual(['Je rijdt naar: de fontein.']);
  expect(await wat(true, false)).toEqual(['Je loopt naar: de fontein.']);
});

/** In een trein waarvan de deuren op stand `open` staan; pas als ze ver genoeg open zijn, is er een weg naar buiten. */
function inTrein(beweging: 'opent' | 'stil') {
  const speler = maakSpeler({ x: 0, y: 0, z: 0, hoek: 0 });
  const deur = { stand: 0.3, beweging };
  const route = (_: Plaats, naar: Plaats) => (deur.stand >= 0.9 ? [naar] : null);
  const bijBericht = vi.fn();
  const acties = maakActies({
    speler, station: { navigatie: { ...navigatie, route } }, fiets: { heeft: () => false }, auto: { rijdt: () => false },
    zitten: { staOp: () => {} }, kijker: {},
    halte: { binnen: () => true, mijn: () => ({ trein: { deurstaten: () => [deur] } }) },
  } as unknown as Wereldbouw, { bijBericht, bijSprong: () => {} });
  return { speler, deur, bijBericht, acties };
}

test('gaan de treindeuren nog open, dan wacht je even en loop je daarna vanzelf', async () => {
  vi.useFakeTimers();
  const { speler, deur, bijBericht, acties } = inTrein('opent');
  acties.loopEnDoe({ x: 5, y: 0, z: 0, hoek: 0 }, 'het perron', () => {});
  await vi.advanceTimersByTimeAsync(1000);
  expect(speler.onderweg()).toBe(false);
  expect(bijBericht.mock.calls).toEqual([['De deuren gaan open. Dan loop je verder.']]);
  deur.stand = 0.95;
  await vi.advanceTimersByTimeAsync(300);
  expect(speler.onderweg()).toBe(true);
  vi.useRealTimers();
});

test('blijven de deuren dicht, dan hoor je meteen dat er geen weg is', async () => {
  const { speler, bijBericht, acties } = inTrein('stil');
  acties.loopEnDoe({ x: 5, y: 0, z: 0, hoek: 0 }, 'het perron', () => {});
  await new Promise((klaar) => setTimeout(klaar));
  expect(speler.onderweg()).toBe(false);
  expect(bijBericht).toHaveBeenCalledWith('Daar weet ik geen veilige weg naartoe.');
});

test('zolang er een weg wordt gezocht blijft dat in beeld staan, en daarna niet meer', async () => {
  vi.useFakeTimers();
  try {
    const { acties, vind, bijBericht } = opzet();
    acties.loopEnDoe({ x: 10, y: 0, z: 0, hoek: 0 }, 'de deur', () => {});
    await vi.advanceTimersByTimeAsync(13_000);
    expect(bijBericht.mock.calls.length).toBeGreaterThan(5);
    expect(new Set(bijBericht.mock.calls.flat())).toEqual(new Set(['Even kijken hoe je daar komt.']));
    void vind();
    await vi.advanceTimersByTimeAsync(10);
    bijBericht.mockClear();
    await vi.advanceTimersByTimeAsync(5000);
    expect(bijBericht).not.toHaveBeenCalled();
  } finally {
    vi.useRealTimers();
  }
});

test('is er met een rolstoel geen weg, dan hoor je wat je tegenhoudt', async () => {
  const wat = async (stoeprand: boolean) => {
    const vloeren = [{ id: 'weg', hoogte: () => 0 }, { id: 'stoep', hoogte: () => (stoeprand ? 0.08 : 0) }] as unknown as Vloer[];
    for (const vloer of vloeren) vloer.vlak = [[0, 0], [9, 9]];
    const speler = maakSpeler({ x: 0, y: 0, z: 0, hoek: 0 });
    speler.zetRolstoel(true);
    const zoekTocht = (_: Plaats, naar: Plaats, { rolstoel }: Loopwensen) =>
      Promise.resolve(rolstoel ? null : { route: [naar], verder: null });
    const bijBericht = vi.fn();
    maakActies({
      speler, station: { navigatie: { ...navigatie, vloerBij: ({ x }: Plaats) => vloeren[x < 5 ? 0 : 1] }, straat: { zoekTocht } },
      halte: { binnen: () => false }, fiets: { heeft: () => false }, auto: { rijdt: () => false }, zitten: { staOp: () => {} }, kijker: {},
    } as unknown as Wereldbouw, { bijBericht, bijSprong: () => {} }).loopEnDoe({ x: 10, y: 0, z: 0, hoek: 0 }, 'de deur', () => {});
    await new Promise((klaar) => setTimeout(klaar));
    return bijBericht.mock.calls.flat();
  };
  expect(await wat(true)).toEqual(['Daar weet ik met een rolstoel geen weg naartoe. De kortste weg gaat over een stoeprand.']);
  expect(await wat(false)).toEqual(['Daar weet ik met een rolstoel geen weg naartoe.']);
});

test('zit je in een auto, dan hoor je dat je eerst moet uitstappen', () => {
  const speler = maakSpeler({ x: 0, y: 0, z: 0, hoek: 0 });
  const bijBericht = vi.fn();
  const acties = maakActies({
    speler, station: { navigatie }, fiets: { heeft: () => false }, auto: { rijdt: () => true }, zitten: { staOp: () => {} }, kijker: {},
    halte: { binnen: () => false },
  } as unknown as Wereldbouw, { bijBericht, bijSprong: () => {} });
  acties.loopEnDoe({ x: 5, y: 0, z: 0, hoek: 0 }, 'het perron', () => {});
  expect(bijBericht).toHaveBeenCalledWith(expect.stringContaining('stap uit'));
  expect(speler.onderweg()).toBe(false);
});
