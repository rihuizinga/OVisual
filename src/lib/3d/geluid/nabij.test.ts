import { Object3D, Vector2 } from 'three';
import { expect, test, vi } from 'vitest';
import { maakDeurdienst } from '../trein/deurdienst';
import { LUSSEN } from './bron/lussen';
import { TREIN_BEREIK } from './bron/trein';
import { WAARSCHUW_S } from './klank/trein';
import { maakKlank, recept } from './klank/voorraad';
import { plaats } from './mix/plaatsing';
import { kiesStemmen } from './mix/stemmen';
import { meetLus } from './motor/doorlopend';
import { maakKlankwereld } from './motor/motor';
import { maakRails, railsterkte } from './motor/rails';
import { SOORTEN } from './soorten/alle';
import type { Klankmens, Lussoort } from './typen';
import { volg, volgMensen } from './volgen';
import { maakDeurwacht, maakVertrekgeluid } from './vertrekgeluid';

const HIER = { x: 0, y: 0, z: 0 };
const oor = { plek: HIER, hoek: 0 };
const WEER: Lussoort[] = ['wind', 'regen', 'vogels', 'interieur'];
const BEREIKEN = [
  ...Object.entries(LUSSEN).filter(([soort]) => !WEER.includes(soort as Lussoort)).map(([soort, { bereik }]) => [soort, bereik] as const),
  ...Object.entries(SOORTEN).filter(([, { aard }]) => aard === 'kort')
    .map(([soort, { bereik }]) => [soort, bereik] as const), ['trein', TREIN_BEREIK] as const,
];

test.each(BEREIKEN)('%s: dichterbij is harder, links is links, en buiten bereik is het stil', (_, bereik) => {
  const op = (x: number) => plaats(oor, { x, y: 1.6, z: 0 }, bereik);
  expect(op(bereik.dichtbij).volume).toBeGreaterThan(op(bereik.dichtbij * 2).volume * 1.8);
  expect(op(bereik.dichtbij * 2).volume).toBeGreaterThan(op(bereik.ver * 0.8).volume);
  expect(op(bereik.ver + 1).volume).toBe(0);
  expect(op(-bereik.dichtbij * 2).pan).toBeLessThan(-0.8);
  expect(op(bereik.dichtbij * 2).pan).toBeGreaterThan(0.8);
});

test('het fluitje draagt over het hele perron, een telefoon niet', () => {
  expect(plaats(oor, { x: 60, y: 1.6, z: 0 }, SOORTEN.fluitje.bereik).volume * SOORTEN.fluitje.volume).toBeGreaterThan(0.03);
  expect(plaats(oor, { x: 60, y: 1.6, z: 0 }, SOORTEN.telefoon.bereik).volume).toBe(0);
});

test('een ding bepaalt zelf waar het klinkt; een koffer zwijgt als hij stilstaat', () => {
  const wereld = maakKlankwereld();
  const elements = Array.from({ length: 16 }, () => 0);
  const stop = volg(wereld, 'koffer', { matrixWorld: { elements } }, { wie: 'Noor' });
  const [bron] = wereld.lussen;
  const loop = (stap: number) => {
    for (let i = 0; i < 25; i++) {
      elements[12]! += stap;
      wereld.tikken.forEach((tik) => tik(0.04, HIER));
    }
    return meetLus(bron!, oor);
  };
  expect(loop(0.056).sterkte).toBeCloseTo(1.4, 1);
  expect(meetLus(bron!, oor).plaatsing.pan).toBeGreaterThan(0);
  expect(loop(0).volume).toBe(0);
  // Verplaatst worden of meerijden is geen lopen.
  expect(loop(1).volume).toBe(0);
  stop();
  expect([wereld.lussen.size, wereld.tikken.size]).toEqual([0, 0]);
});

test('geroezemoes en stappen horen bij echte mensen in de buurt', () => {
  const wereld = maakKlankwereld();
  let mensen: Klankmens[] = [
    { id: 1, plek: { x: 3, y: 0, z: 0 }, praat: true }, { id: 2, plek: { x: 4, y: 0, z: 0 }, praat: true },
    { id: 3, plek: { x: -5, y: 0, z: 0 }, snelheid: 1.4, koffer: true }, { id: 4, plek: { x: 200, y: 0, z: 0 }, praat: true, koffer: true },
  ];
  const stop = volgMensen(wereld, () => mensen);
  const tik = () => wereld.tikken.forEach((doe) => doe(0.04, HIER));
  const tel = (soort: Lussoort) => [...wereld.lussen].filter((bron) => bron.soort === soort).length;
  tik();
  expect([tel('stappen'), tel('koffer'), tel('geroezemoes')]).toEqual([3, 1, 1]);
  const murmel = [...wereld.lussen].find(({ soort }) => soort === 'geroezemoes')!;
  expect(meetLus(murmel, oor)).toMatchObject({ sterkte: 2 });
  mensen = [{ id: 3, plek: { x: -5, y: 0, z: 0 }, snelheid: 1.4 }];
  tik();
  expect([tel('stappen'), tel('koffer'), tel('geroezemoes')]).toEqual([1, 0, 0]);
  mensen = [];
  tik();
  expect(wereld.lussen.size).toBe(0);
  stop();
});

test('wie zijn eigen voeten heeft krijgt geen tweede stap, en wie zwijgt telt maar een beetje mee', () => {
  const wereld = maakKlankwereld();
  const plek = { x: 3, y: 0, z: 0 };
  volgMensen(wereld, () => [
    { id: 1, plek, praat: 1, eigenVoeten: true, koffer: true }, { id: 2, plek, praat: 0.25, eigenVoeten: true },
  ]);
  wereld.tikken.forEach((doe) => doe(0.04, HIER));
  expect([...wereld.lussen].map(({ soort }) => soort)).toEqual(['koffer', 'geroezemoes']);
  expect(meetLus([...wereld.lussen][1]!, oor).sterkte).toBe(1.25);
});

test('hoogstens drie van een soort, de dichtste en belangrijkste eerst', () => {
  const groep = { naam: 'stappen', hoogstens: 3 };
  const stappen = Array.from({ length: 20 }, (_, i) => ({ bron: `stap${i}`, volume: 0.3 - i * 0.01, belang: 1, groep }));
  const keuze = kiesStemmen([...stappen, { bron: 'roltrap', volume: 0.05, belang: 1 }], () => false);
  expect([...keuze]).toEqual(['stap0', 'stap1', 'stap2', 'roltrap']);
});

test('rails zingen voor aankomst, niet bij vertrek of stilstand', () => {
  expect(railsterkte(120, 20, true)).toBeGreaterThan(0.6);
  expect(railsterkte(120, 20, true)).toBeGreaterThan(railsterkte(250, 20, true));
  for (const [afstand, nadert] of [[120, -20], [120, 0], [400, 20], [5, 20]] as const) expect(railsterkte(afstand, nadert, true)).toBe(0);
  const wereld = maakKlankwereld();
  let x = -200;
  wereld.treinen.add({ familie: 'sng', kop: () => ({ x, y: 0, z: 0 }), staart: () => ({ x: x - 80, y: 0, z: 0 }), snelheid: () => 20 });
  const rails = maakRails(wereld);
  expect(meetLus(rails(oor, 0.04)[0]!, oor).volume).toBe(0);
  x += 0.8;
  const [eerst] = rails(oor, 0.04);
  expect(meetLus(eerst!, oor).volume).toBeGreaterThan(0);
  expect(meetLus(eerst!, oor).plaatsing.pan).toBeLessThan(-0.7);
});

function vertrek(stap: number, van = 40, conducteur = true) {
  const speel = vi.fn<(soort: string, plek?: unknown) => void>();
  let nog: number | null = null;
  const deuren = [-30, -10, 4, 12, 40].map((x) => ({ x, y: 0, z: -3 }));
  const geluid = maakVertrekgeluid({ speel }, {
    nog: () => nog, deuren: () => deuren,
    conducteur: conducteur ? { plek: { x: 20, y: 0, z: -2 }, deur: { x: 21, y: 0, z: -3 } } : undefined,
  });
  geluid.ververs(HIER);
  const tijden: [string, number][] = [];
  for (nog = van; nog > -3; nog -= stap) {
    const eerder = speel.mock.calls.length;
    geluid.ververs(HIER);
    for (const [soort] of speel.mock.calls.slice(eerder)) tijden.push([soort, nog]);
  }
  return { tijden, speel };
}

test.each([1 / 60, 0.25, 1.3])('fluitje precies één keer en voor de deuren, bij beelden van %s seconde', (stap) => {
  const { tijden } = vertrek(stap);
  expect(tijden.map(([soort]) => soort)).toEqual(
    ['deurOpen', 'deurOpen', 'fluitje', 'deurpiep', 'deurDicht', 'deurDicht', 'deurDicht']);
  const op = (soort: string) => tijden.find(([naam]) => naam === soort)![1];
  expect(op('fluitje')).toBeGreaterThan(op('deurpiep'));
  expect(op('deurpiep')).toBeGreaterThan(op('deurDicht'));
});

test('de dichtste deuren klinken op hun eigen plek, en de conducteur bij zijn deur', () => {
  const { speel } = vertrek(0.1);
  expect(speel.mock.calls.filter(([soort]) => soort === 'deurDicht').map(([, plek]) => (plek as { x: number }).x)).toEqual([4, -10, 21]);
  expect(speel.mock.calls.find(([soort]) => soort === 'fluitje')![1]).toMatchObject({ x: 20 });
});

test('zonder conducteur geen fluitje, en wie halverwege aankomt hoort niets achteraf', () => {
  expect(vertrek(0.1, 40, false).tijden.map(([soort]) => soort)).not.toContain('fluitje');
  const speel = vi.fn();
  const geluid = maakVertrekgeluid({ speel }, { nog: () => 8, deuren: () => [HIER] });
  geluid.ververs(HIER);
  geluid.ververs(HIER);
  expect(speel).not.toHaveBeenCalled();
});

test('piep zolang het licht knippert, schuiven zolang de deuren bewegen', () => {
  const beeld = { deuren: [new Vector2(), new Vector2()], lampen: new Object3D(), perron: new Vector2() };
  const trein = maakDeurdienst({ ...beeld, aantal: 2, eigen: -1 }, () => false, () => 1);
  const wacht = maakDeurwacht(trein, 0);
  const nieuws: [string, number][] = [];
  let t = 0;
  const loop = (sec: number) => {
    for (const eind = t + sec; t < eind; t += 0.05) {
      trein.stap(0.05);
      const wat = wacht();
      if (wat) nieuws.push([wat, t]);
    }
  };
  trein.open();
  loop(4);
  trein.sluit();
  loop(5);
  expect(nieuws.map(([wat]) => wat)).toEqual(['deurOpen', 'deurpiep', 'deurDicht']);
  expect(nieuws[2]![1] - nieuws[1]![1]).toBeCloseTo(WAARSCHUW_S, 0);
  expect(maakDeurwacht(trein, 1)()).toBeNull();
  expect(maakKlank('deurpiep/0/0').length / recept('deurpiep/0/0').rate).toBeCloseTo(WAARSCHUW_S, 2);
});
