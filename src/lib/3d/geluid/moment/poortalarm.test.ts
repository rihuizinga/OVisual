import { beforeEach, expect, test, vi } from 'vitest';
import { band, piek } from '../klank/dsp';
import { ALARM_S, poortalarm } from '../klank/station';
import { plaats } from '../mix/plaatsing';
import { maakKlankwereld, type Motor } from '../motor/motor';
import { SOORTEN } from '../soorten/alle';
import { ROEP } from '../stem/bezetting';
import { plaatsStem } from '../stem/sprekers';
import { maakPoortalarm } from './poortalarm';

const POORTJE = { x: 4, y: 0, z: 0 };
const speel = vi.fn<(soort: string) => boolean>();
const [laadGesprek, zeg] = [vi.fn(() => Promise.resolve(true)), vi.fn(() => ({ duur: null, stop() {} }))];
let [aan, wereld, alarm] = [true, maakKlankwereld(), {} as ReturnType<typeof maakPoortalarm>];
const verder = (sec: number) => {
  for (let t = 0; t < sec; t += 0.05) wereld.tikken.forEach((tik) => tik(0.05, { x: 0, y: 0, z: 0 }));
};

beforeEach(() => {
  [speel, laadGesprek, zeg].forEach((nep) => nep.mockClear());
  speel.mockReturnValue(true);
  [aan, wereld] = [true, maakKlankwereld()];
  alarm = maakPoortalarm(wereld, () => (aan ? { speel } as unknown as Motor : null), { laadGesprek, zeg });
});

test('eerst het alarm uit het poortje, dan roept de medewerker, en nooit twee alarmen tegelijk', () => {
  alarm.poortalarm({ plek: POORTJE, medewerker: { x: 9, y: 0, z: 0 } });
  expect(speel).toHaveBeenCalledExactlyOnceWith('poortalarm', POORTJE, 'station');
  expect(zeg).not.toHaveBeenCalled();
  verder(0.5);
  alarm.poortalarm({ plek: { ...POORTJE, x: 6 } });
  expect(speel).toHaveBeenCalledOnce();
  verder(1);
  expect(zeg).toHaveBeenCalledExactlyOnceWith(ROEP, expect.objectContaining({ roept: true }), expect.objectContaining({ x: 9 }), 'poort');
  verder(ALARM_S);
  alarm.poortalarm({ plek: POORTJE });
  expect(speel).toHaveBeenCalledTimes(2);
});

test('staat het geluid uit of hoor je het niet, dan roept er ook niemand', () => {
  aan = false;
  alarm.poortalarm({ plek: POORTJE });
  aan = true;
  speel.mockReturnValue(false);
  alarm.poortalarm({ plek: POORTJE });
  verder(3);
  expect(zeg).not.toHaveBeenCalled();
  // Een alarm dat je niet hoorde, houdt het volgende niet tegen.
  speel.mockReturnValue(true);
  alarm.poortalarm({ plek: POORTJE });
  expect(speel).toHaveBeenCalledTimes(2);
});

test('drie tellen, zonder pijnlijk hoge tonen, en weg na ongeveer 25 meter', () => {
  const golf = poortalarm(16_000);
  expect(golf).toHaveLength(ALARM_S * 16_000);
  expect(piek(golf)).toBeLessThan(0.45);
  const hoog = band(6500, 16_000, 1);
  expect(piek(golf.map((x) => hoog(x)))).toBeLessThan(piek(golf) * 0.3);
  const hoor = (x: number) => plaats({ plek: { x: 0, y: 0, z: 0 }, hoek: 0 }, { x, y: 0, z: 0 }, SOORTEN.poortalarm.bereik).volume;
  expect(hoor(20)).toBeGreaterThan(0);
  expect(hoor(27)).toBe(0);
});

test('een roep versta je veel verder dan gewoon praten', () => {
  const [oor, ver] = [{ plek: { x: 0, y: 0, z: 0 }, hoek: 0 }, { x: 10, y: 0, z: 0 }];
  expect(plaatsStem(oor, ver, true).helderHz).toBeGreaterThan(plaatsStem(oor, ver).helderHz * 4);
  expect(plaatsStem(oor, ver, true).volume).toBeGreaterThan(plaatsStem(oor, ver).volume);
});
