import { expect, test } from 'vitest';
import { lettergrepen, maakPassen, staplengte, stemkleurVan, voetstapVan } from './kort';
import { AANDRIJVING, treinfamilie, treinklank } from './treinsoort';

test('je loopt ongeveer twee stappen per seconde en rent er drie', () => {
  const tel = (ms: number) => {
    const pas = maakPassen();
    return Array.from({ length: 600 }, () => pas(1 / 60, ms)).filter(Boolean).length / 10;
  };
  expect(tel(1.5)).toBeGreaterThan(1.7);
  expect(tel(1.5)).toBeLessThan(2.1);
  expect(tel(4.2)).toBeGreaterThan(2.6);
  expect(tel(4.2)).toBeLessThan(3.2);
  expect(tel(0)).toBe(0);
  expect(tel(NaN)).toBe(0);
  expect(staplengte(1.4)).toBeCloseTo(0.76, 1);
});

test('herkent treinen uit de namen van de bron', () => {
  expect(['SNG III', 'nsr_flirt_3', 'icng_5', 'ICM III', 'VIRM IV', 'ddz_4', 'slt_6', 'GTW', null].map(treinfamilie))
    .toEqual(['sng', 'flirt', 'icng', 'icm', 'virm', 'ddz', 'slt', 'onbekend', 'onbekend']);
});

test('sneller is harder en hoger; stilstaan zoemt alleen', () => {
  for (const soort of Object.values(AANDRIJVING)) {
    const [stil, traag, snel] = [0, 5, 35].map((v) => treinklank(soort, v, 0));
    expect(stil).toMatchObject({ rollen: 0, motor: 0, fluit: 0, piep: 0 });
    expect(stil!.stationair).toBeGreaterThan(0.2);
    expect(snel!.rollen).toBeGreaterThan(traag!.rollen);
    expect(snel!.motorHz).toBeGreaterThan(traag!.motorHz);
  }
});

test('remmen piept vlak voor stilstand, wegrijden niet', () => {
  expect(treinklank(AANDRIJVING.icm, 2, -0.6).piep).toBeGreaterThan(0.5);
  expect(treinklank(AANDRIJVING.icm, 2, 0.6).piep).toBe(0);
  expect(treinklank(AANDRIJVING.icm, 25, -0.6).piep).toBe(0);
  expect(Object.values(treinklank(AANDRIJVING.slt, NaN, NaN)).every(Number.isFinite)).toBe(true);
});

test('elk soort trein klinkt anders', () => {
  const klanken = Object.values(AANDRIJVING).map((soort) => Math.round(treinklank(soort, 8, 0.6).motorHz));
  expect(new Set(klanken).size).toBe(klanken.length);
});

test('iedereen heeft een vaste stem; een vraag gaat omhoog', () => {
  expect(stemkleurVan('Noor')).toEqual(stemkleurVan('Noor'));
  expect(stemkleurVan('Noor')).not.toEqual(stemkleurVan('Bram'));
  const stem = { hoogte: 1, tempo: 6, zang: 0.5 };
  expect(lettergrepen('Ga je mee?', stem).at(-1)!.tempo).toBeGreaterThan(lettergrepen('Ga je mee.', stem).at(-1)!.tempo);
  expect(lettergrepen('Hallo, hoe is het', stem)).toHaveLength(5);
  expect(lettergrepen('a '.repeat(80), stem).length).toBeLessThanOrEqual(14);
  expect(lettergrepen('', stem)).toEqual([]);
});

test('klinkers klinken alleen waar ze liggen; een straat zonder opgave blijft steen', () => {
  expect(voetstapVan('straat', 4, 'klinker').nodig[0]).toMatch(/^klinker/);
  expect(voetstapVan('straat', 4).nodig[0]).toMatch(/^steen/);
});
