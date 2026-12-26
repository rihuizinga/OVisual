import { describe, expect, test } from 'vitest';
import { maakSpoorruimte } from '../../../navigatie/vloeren/spoorruimte';
import { laad, laadKaart, type Proefcode } from '../proef/laad';
import { meetKaart } from '../meetKaart';
import { dakhoogte, isSteun, zoekHallendaken } from './hallendak';
import { sneden } from './aanvullen';

const kaartVan = (code: Proefcode) => meetKaart(laadKaart(code).plattegrond)!;

test('alleen een kap over meer perrons is een groot dak, een brug of een gewone perronkap niet', () => {
  const aantal = (code: Proefcode) => zoekHallendaken(kaartVan(code), null, 'plat').length;
  expect((['ASD', 'RTD', 'AMF', 'HT', 'SHL', 'HTN', 'CL'] as const).map(aantal)).toEqual([1, 1, 0, 0, 0, 0, 0]);
});

describe.each([['ASD', 'boog'], ['RTD', 'plat']] as const)('het grote dak van %s', (code, soort) => {
  const kaart = kaartVan(code);
  const daken = zoekHallendaken(kaart, null, soort);

  test('ligt hoog genoeg boven elk perron en rust op een deel ervan', () => {
    const perrons = kaart.perrons.filter(({ klein }) => !klein)
      .flatMap(({ vloer }) => sneden(vloer.vlak.map(kaart.stelsel.naarLokaal), 10)).map(({ van, tot }) => (van + tot) / 2);
    const hoogtes = perrons.map((v) => dakhoogte(daken, v, 10));
    expect(hoogtes.length).toBeGreaterThan(4);
    for (const hoog of hoogtes) expect(hoog! - kaart.perronY).toBeGreaterThan(6);
    const steun = perrons.filter((v) => isSteun(daken, v, 10));
    expect(steun.length).toBeGreaterThan(1);
  });

  test('stopt waar de kaart geen kap meer kent, en dekt geen stad naast de perrons', () => {
    const { rijen } = daken[0]!;
    expect(dakhoogte(daken, 10, rijen.at(-1)!.u + 5)).toBeNull();
    const breedste = Math.max(...rijen.map(({ lijnen }) => lijnen.at(-1)! - lijnen[0]!));
    expect(breedste).toBeLessThan(170);
  });

  test('geen kolom staat op of vlak langs een spoor', () => {
    const { station } = laad(code);
    const ruimte = maakSpoorruimte(kaart.treinsporen);
    const kolommen = station.hindernissen.filter(({ vlak, van, tot }) => tot - van > 4.5 && Math.hypot(
      vlak[0]![0] - vlak[2]![0], vlak[0]![1] - vlak[2]![1]) < 1);
    expect(kolommen.length).toBeGreaterThan(20);
    for (const { vlak: [a, , c] } of kolommen) {
      expect(ruimte.tot((a![0] + c![0]) / 2, (a![1] + c![1]) / 2)).toBeGreaterThan(2.2);
    }
  });
});
