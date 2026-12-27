import { describe, expect, test } from 'vitest';
import { ligtBinnen } from '../../basis/vlakzoeker';
import { meetKaart, oppervlakte } from '../meetKaart';
import { laad, laadKaart } from '../proef/laad';
import { KOPGEBOUWEN, maakDeuren, maakRuitennet, zoekKolommen } from './gebouw';
import { sporenBijKop } from './kopborden';

const GVC = KOPGEBOUWEN.GVC!;

describe('het dak van Den Haag Centraal', () => {
  const { ruiten, balken } = maakRuitennet(GVC);

  test('heeft ongeveer zo veel ruiten als in het echt: 218', () => {
    expect(ruiten.length).toBeGreaterThan(218 * 0.9);
    expect(ruiten.length).toBeLessThan(218 * 1.25);
  });

  test('dekt de hele hal, zonder gaten of overlap', () => {
    const oppervlak = ruiten.reduce((som, ruit) => som + Math.abs(ruit.reduce((deel, [v, u], i) => {
      const [w, t] = ruit[(i + 1) % 4]!;
      return deel + (v * t - w * u) / 2;
    }, 0)), 0);
    const [{ dakV, dakU }] = [GVC];
    expect(oppervlak).toBeCloseTo((dakV[1] - dakV[0]) * (dakU[1] - dakU[0]), 3);
  });

  test('heeft onder elke rand van een ruit een balk', () => {
    const sleutel = ([v, u]: readonly [number, number]) => `${v.toFixed(2)} ${u.toFixed(2)}`;
    const heel = ruiten.filter((ruit) => new Set(ruit.map(sleutel)).size === 4
      && ruit.every(([v, u]) => v > GVC.dakV[0] && v < GVC.dakV[1] && u > GVC.dakU[0] && u < GVC.dakU[1]));
    const bekend = new Set(balken.flatMap(([a, b]) => [`${sleutel(a)}|${sleutel(b)}`, `${sleutel(b)}|${sleutel(a)}`]));
    for (const ruit of heel) ruit.forEach((punt, i) => expect(bekend.has(`${sleutel(punt)}|${sleutel(ruit[(i + 1) % 4]!)}`)).toBe(true));
  });
});

test('een kolom schuift op voor wat er al staat, en blijft weg als er niets vrij is', () => {
  expect(zoekKolommen(GVC, () => true)).toHaveLength(8);
  expect(zoekKolommen(GVC, () => false)).toEqual([]);
  const [eerste] = zoekKolommen(GVC, () => true);
  const [opzij] = zoekKolommen(GVC, (v, u) => Math.hypot(v - eerste![0], u - eerste![1]) > 1);
  expect(Math.hypot(opzij![0] - eerste![0], opzij![1] - eerste![1])).toBeCloseTo(1.5);
});

test('paden die vlak naast elkaar binnenkomen, delen één brede deur', () => {
  const deuren = maakDeuren([[-83, -80], [-78, -75], [-20, -17]], [-100, 0], 6, 4);
  expect(deuren).toHaveLength(2);
  expect(deuren[0]![0]).toBeLessThanOrEqual(-83);
  expect(deuren[0]![1]).toBeGreaterThanOrEqual(-75);
});

describe('Den Haag Centraal', () => {
  const { station, navigatie, perrons, totSpoor } = laad('GVC');
  const { plattegrond } = laadKaart('GVC');
  const kaart = meetKaart(plattegrond, undefined, GVC)!;
  const wereld = (v: number, u: number, y = 0) => {
    const [x, z] = kaart.stelsel.naarWereld(v, u);
    return { x, y, z };
  };

  test('heeft acht boomkolommen, los van de sporen', () => {
    // Een kolom is negentig centimeter breed en even diep; de stukken wand zijn dunner of langer.
    const kolommen = station.hindernissen.filter(({ vlak, tot }) => tot === GVC.hoog && Math.abs(oppervlakte(vlak) - 0.81) < 0.01);
    expect(kolommen).toHaveLength(8);
    for (const { vlak } of kolommen) for (const [x, z] of vlak) expect(totSpoor({ x, y: kaart.basis, z })).toBeGreaterThan(2);
  });

  test('laat je door de deuren in beide zijwanden naar elk perron, en niet door het glas', () => {
    const [west, oost] = GVC.v;
    for (const buiten of [wereld(west - 6, -82.8), wereld(oost + 2.2, -129)]) {
      for (const { id, plek } of perrons) expect(navigatie.route(buiten, plek, { metKaart: true }), id).not.toBeNull();
    }
    const glas = station.hindernissen.filter(({ tot }) => tot === GVC.hoog).map(({ vlak }) => vlak);
    const { x, z } = wereld(west, -142);
    expect(glas.some((vlak) => ligtBinnen([x, z], vlak))).toBe(true);
  });

  test('noemt bij elke kop de sporen die er links en rechts van liggen', () => {
    expect(sporenBijKop(kaart, 'perron:6')).toEqual(['8', '9']);
    expect(sporenBijKop(kaart, 'perron:0')).toEqual(['2', '3']);
    expect(sporenBijKop(kaart, 'bestaat niet')).toEqual([]);
  });
});
