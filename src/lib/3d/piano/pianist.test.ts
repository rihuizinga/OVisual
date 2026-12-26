import { expect, test, vi } from 'vitest';
import { ALLE_LIEDJES, leesWijs, liedjesOp, type Lied, type Noot } from './liedjes';
import { EERSTE, LAATSTE } from './maten';
import { maakPianist } from './pianist';

/** Een klankbord dat onthoudt welke tonen nog klinken. */
function maakBord() {
  const klinkt = new Map<number, number>();
  let aangeslagen = 0;
  return {
    klinkt, aantal: () => aangeslagen,
    aan(toets: number) {
      aangeslagen += 1;
      klinkt.set(toets, (klinkt.get(toets) ?? 0) + 1);
    },
    uit: (toets: number) => void klinkt.delete(toets),
    stil: () => klinkt.clear(),
  };
}
const wacht = (pianist: ReturnType<typeof maakPianist>, sec: number) => {
  for (let t = 0; t < sec; t += 0.033) pianist.ververs(0.033);
};
const elise = ALLE_LIEDJES.find(({ id }) => id === 'elise')!;
const jacob = ALLE_LIEDJES.find(({ id }) => id === 'vader-jacob')!;

test('leest een wijs met kruisen, rusten en tellen', () => {
  expect(leesWijs('C4 D#4:2 r A0', 0.5, 'melodie').noten.map(({ toets, begin }) => [toets, begin])).toEqual([[60, 0], [63, 0.5], [21, 2]]);
  expect(() => leesWijs('H4', 1, 'melodie')).toThrow('H4');
});

test('alle liedjes passen op de piano, en geen toets wordt ingedrukt terwijl hij nog vastzit', () => {
  for (const { naam, noten } of ALLE_LIEDJES) {
    for (const noot of noten) {
      expect(noot.toets >= EERSTE && noot.toets <= LAATSTE, naam).toBe(true);
      const vast = (een: Noot) => een.begin <= noot.begin && een.begin + een.duur > noot.begin + 1e-6;
      const dubbel = noten.find((een) => een !== noot && een.toets === noot.toets && vast(een));
      expect(dubbel && `${naam} ${noot.begin}`).toBeUndefined();
    }
  }
});

test('rond de kerst ligt er een kerstlied bovenaan, en verder nooit', () => {
  const op = (dag: string) => liedjesOp(new Date(`${dag}T12:00:00+01:00`).getTime()).map(({ id }) => id);
  expect(op('2026-12-26')[0]).toBe('stille-nacht');
  expect(op('2027-01-06')).toContain('stille-nacht');
  for (const dag of ['2026-12-05', '2027-01-07', '2026-07-01']) expect(op(dag)).not.toContain('stille-nacht');
});

test('een voorgespeeld liedje speelt elke noot en laat alles los', () => {
  const [bord, klaar] = [maakBord(), vi.fn()];
  const pianist = maakPianist(bord, klaar);
  pianist.speel(elise, 'voor');
  wacht(pianist, 4);
  expect(pianist.diep().length).toBeGreaterThan(0);
  wacht(pianist, elise.duur);
  expect(bord.aantal()).toBe(elise.noten.length);
  expect([...bord.klinkt]).toEqual([]);
  expect(pianist.diep()).toEqual([]);
  expect(klaar).toHaveBeenCalledWith(elise, 'voor');
});

test('meespelen wacht op jou, een foute toets klinkt gewoon, en een ander octaaf is ook goed', () => {
  const [bord, klaar] = [maakBord(), vi.fn()];
  const pianist = maakPianist(bord, klaar);
  const speel = (toets: number) => {
    pianist.druk(toets);
    pianist.los(toets);
  };
  pianist.speel(jacob, 'mee');
  wacht(pianist, 5);
  expect(bord.aantal()).toBe(0);
  expect(pianist.volgende()).toBe(60);
  speel(61);
  expect(bord.aantal()).toBe(1);
  expect(pianist.volgende()).toBe(60);
  speel(72);
  expect(pianist.volgende()).toBe(62);
  let toets: number | null;
  while ((toets = pianist.volgende()) !== null) {
    speel(toets);
    wacht(pianist, 0.4);
  }
  expect(klaar).toHaveBeenCalledWith(jacob, 'mee');
  expect(bord.aantal()).toBe(jacob.noten.length + 1);
  wacht(pianist, 3);
  expect([...bord.klinkt]).toEqual([]);
});

test('alles loslaten werkt op elk moment', () => {
  const bord = maakBord();
  const pianist = maakPianist(bord);
  const begin: ((lied: Lied) => void)[] = [(lied) => pianist.speel(lied, 'voor'), (lied) => pianist.speel(lied, 'mee')];
  for (const doe of begin) {
    doe(elise);
    pianist.druk(76);
    pianist.druk(75);
    wacht(pianist, 1.3);
    pianist.losAlles();
    pianist.stopLied();
    expect([...bord.klinkt]).toEqual([]);
    expect(pianist.diep()).toEqual([]);
    wacht(pianist, 2);
    expect([...bord.klinkt]).toEqual([]);
  }
});
