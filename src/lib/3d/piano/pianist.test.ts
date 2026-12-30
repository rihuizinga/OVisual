import { expect, test, vi } from 'vitest';
import { ALLE_LIEDJES, leesWijs, liedjesOp, melodieVan, type Lied, type Noot } from './liedjes';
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
  expect(klaar).toHaveBeenCalledWith(elise, null);
});

/** Speelt de melodie met zoveel vertraging per noot; zonder getal sla je die noot over. */
function speelMee(pianist: ReturnType<typeof maakPianist>, lied: Lied, laat: (i: number) => number | null) {
  const noten = melodieVan(lied).map(({ toets, begin }, i) => ({ toets, op: laat(i) === null ? null : begin + laat(i)! }));
  for (let t = noten[0]!.op!; t < lied.duur + 1; t += 0.02) {
    for (const noot of noten) {
      if (noot.op === null || noot.op > t + 1e-6) continue;
      noot.op = null;
      pianist.druk(noot.toets);
      pianist.los(noot.toets);
    }
    pianist.ververs(0.02);
  }
}

test('het liedje wacht op jouw eerste noot en loopt dan door; een ander octaaf is ook goed', () => {
  const bord = maakBord();
  const pianist = maakPianist(bord);
  pianist.speel(jacob, 'mee');
  wacht(pianist, 5);
  pianist.druk(67);
  expect(pianist.lied()).toMatchObject({ loopt: false, woord: null });
  expect(bord.aantal()).toBe(1);
  pianist.druk(72);
  expect(pianist.lied()).toMatchObject({ loopt: true, woord: 'raak' });
  expect(pianist.volgende()).toBe(62);
  wacht(pianist, 0.1);
  pianist.druk(62);
  expect(pianist.lied()!.woord).toBe('vroeg');
  expect(pianist.volgende()).toBe(62);
  wacht(pianist, 0.8);
  expect(pianist.lied()).toMatchObject({ woord: 'gemist' });
  expect(pianist.lied()!.uitslag).toMatch(/^rg\./);
  expect(pianist.volgende()).toBe(64);
});

test('op tempo is elk liedje helemaal te halen; te laat of niets spelen telt niet, en de piano speelt gewoon door', () => {
  for (const lied of ALLE_LIEDJES) {
    const van = melodieVan(lied).length;
    for (const [laat, raak] of [[() => 0, van], [() => 0.12, van], [(i: number) => (i ? null : 0), 1]] as const) {
      const [bord, klaar] = [maakBord(), vi.fn()];
      const pianist = maakPianist(bord, klaar);
      pianist.speel(lied, 'mee');
      speelMee(pianist, lied, laat);
      expect(klaar, lied.id).toHaveBeenCalledExactlyOnceWith(lied, { raak, van });
      expect(bord.aantal(), lied.id).toBe(lied.noten.length - van + raak);
      expect([...bord.klinkt]).toEqual([]);
    }
  }
});

test('ging de app even weg, dan wacht het liedje op de volgende noot', () => {
  const bord = maakBord();
  const pianist = maakPianist(bord);
  pianist.speel(jacob, 'mee');
  pianist.druk(60);
  wacht(pianist, 0.1);
  pianist.losAlles();
  const klonk = bord.aantal();
  wacht(pianist, 5);
  expect(bord.aantal()).toBe(klonk);
  expect(pianist.lied()).toMatchObject({ loopt: false });
  expect(pianist.volgende()).toBe(62);
  pianist.druk(62);
  expect(pianist.lied()).toMatchObject({ loopt: true, woord: 'raak' });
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

test('net een toets ernaast telt mee en klinkt goed; verder ernaast is fout', () => {
  const bord = maakBord();
  const pianist = maakPianist(bord);
  pianist.speel(jacob, 'mee');
  pianist.druk(61);
  expect(pianist.lied()).toMatchObject({ loopt: true, woord: 'raak' });
  expect([...bord.klinkt.keys()]).toEqual([60]);
  pianist.los(61);
  expect(bord.klinkt.has(60)).toBe(false);
  expect(pianist.slecht()).toBe(false);
  for (let i = 0; i < 8; i++) {
    pianist.druk(68);
    pianist.los(68);
  }
  expect(pianist.slecht()).toBe(true);
});
