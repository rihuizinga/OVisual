import { describe, expect, test } from 'vitest';
import { inBeeldOm, maakHaltedienst, type Dienststand, OVERNAME_M, remtijd, TOP_MS } from './haltedienst';

const VERTREK = 1_000_000;

/** Speelt de tijd af; de deuren hebben na het vertrekmoment nog `deuren` seconden nodig. */
function speel(
  dienst: ReturnType<typeof maakHaltedienst>, van: number, tot: number, verwacht: (nu: number) => number = () => VERTREK, deuren = 0,
) {
  const standen: (Dienststand & { nu: number })[] = [];
  let sinds: number | null = null;
  for (let nu = van; nu < tot; nu += 100) {
    const dicht = sinds !== null && nu - sinds >= deuren * 1000;
    const stand = dienst.stap(nu, verwacht(nu), dicht);
    if (stand.nog === 0) sinds ??= nu;
    standen.push({ ...stand, nu });
  }
  return standen;
}

const eerste = (standen: ReturnType<typeof speel>, fase: string) => standen.find((stand) => stand.fase === fase)!;

describe('een trein bij een halte', () => {
  const begin = inBeeldOm(VERTREK);

  test('rijdt binnen, staat stil en vertrekt op tijd, zonder sprong', () => {
    const standen = speel(maakHaltedienst(VERTREK, begin), begin, VERTREK + 20_000);
    expect(standen[0]!.langs).toBeLessThan(-350);
    standen.slice(1).forEach(({ langs }, i) => {
      const stap = langs - standen[i]!.langs;
      expect(stap).toBeGreaterThanOrEqual(0);
      expect(stap).toBeLessThanOrEqual(2.21);
    });
    expect(eerste(standen, 'staat').nu).toBe(VERTREK - 75_000);
    expect(Math.abs(eerste(standen, 'weg').nu - VERTREK)).toBeLessThanOrEqual(200);
  });

  test('wacht met wegrijden tot de deuren dicht zijn', () => {
    const standen = speel(maakHaltedienst(VERTREK, begin), begin, VERTREK + 20_000, undefined, 6);
    expect(eerste(standen, 'weg').nu).toBeGreaterThanOrEqual(VERTREK + 6000);
  });

  test('vertraging schuift het vertrek op, maar niet meer als het vertrek al begonnen is', () => {
    const later = (vanaf: number) => (nu: number) => (nu >= vanaf ? VERTREK + 120_000 : VERTREK);
    const optijd = speel(maakHaltedienst(VERTREK, begin), begin, VERTREK + 130_000, later(VERTREK - 60_000));
    expect(eerste(optijd, 'weg').nu).toBeGreaterThanOrEqual(VERTREK + 120_000);
    const telaat = speel(maakHaltedienst(VERTREK, begin), begin, VERTREK + 130_000, later(VERTREK - 20_000));
    expect(eerste(telaat, 'weg').nu).toBeLessThan(VERTREK + 1000);
  });

  test('wordt het vertrek vervroegd, dan blijft er tijd voor de conducteur', () => {
    const vroeger = (nu: number) => (nu >= VERTREK - 60_000 ? VERTREK - 55_000 : VERTREK);
    const standen = speel(maakHaltedienst(VERTREK, begin), begin, VERTREK, vroeger);
    const nogs = standen.filter(({ fase }) => fase === 'staat').map(({ nog }) => nog);
    expect(nogs.some((nog) => nog > 31 && nog <= 32)).toBe(true);
  });

  test('is het spoor laat vrij, dan komt hij later en staat hij toch lang genoeg', () => {
    const nu = VERTREK - 10_000;
    const standen = speel(maakHaltedienst(VERTREK, nu), nu, VERTREK + 100_000);
    expect(standen[0]!.fase).toBe('komt');
    expect(eerste(standen, 'weg').nu - eerste(standen, 'staat').nu).toBeGreaterThanOrEqual(45_000);
  });

  test('wie binnenkomt als de trein er al staat, ziet hem staan', () => {
    const nu = VERTREK - 50_000;
    expect(maakHaltedienst(VERTREK, nu, { staatAl: true }).stap(nu, VERTREK, true)).toEqual({ fase: 'staat', langs: 0, nog: 50 });
  });

  test('zolang de speler binnen is vertrekt hij niet, en daarna komt de hele ronde van de conducteur nog', () => {
    const dienst = maakHaltedienst(VERTREK, begin);
    for (let nu = begin; nu < VERTREK - 12_000; nu += 100) dienst.stap(nu, VERTREK, false);
    expect(dienst.stap(VERTREK - 12_000, VERTREK, false, true).nog).toBe(34);
    expect(dienst.stap(VERTREK + 600_000, VERTREK, true, true)).toEqual({ fase: 'staat', langs: 0, nog: 34 });
    expect(dienst.stap(VERTREK + 601_000, VERTREK, false).nog).toBe(32);
    expect(dienst.stap(VERTREK + 635_000, VERTREK, true).nog).toBe(0);
    expect(dienst.stap(VERTREK + 636_000, VERTREK, true).fase).toBe('weg');
  });

  test('een trein die al rijdt, wordt op dezelfde plek en snelheid overgenomen', () => {
    const dienst = maakHaltedienst(VERTREK, begin, { vanaf: OVERNAME_M });
    const [een, twee] = [dienst.stap(begin, VERTREK, true), dienst.stap(begin + 1000, VERTREK, true)];
    expect(een.langs).toBeCloseTo(-OVERNAME_M, 3);
    expect(twee.langs - een.langs).toBeCloseTo(TOP_MS, 3);
    expect(dienst.stap(begin + remtijd(OVERNAME_M) * 1000 + 1, VERTREK, true).fase).toBe('staat');
  });
});
