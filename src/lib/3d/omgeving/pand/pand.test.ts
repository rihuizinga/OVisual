import { describe, expect, test } from 'vitest';
import { mengDakkleur, middelsteKleur, platMateriaalBij, schuinMateriaalBij } from './uiterlijk/dakkleur';
import { metKaart, zoekKaartkleur } from './uiterlijk/kaart';
import { vindRijen } from './uiterlijk/rijen';
import { kiesGevelsoort, kiesPandstijl } from './uiterlijk/stijl';
import type { Kleur, Pandgegevens, Tegelvorm } from './typen';
import { MATERIAAL, RAAM } from './typen';
import { verwerkTegel } from './verwerkTegel';
import { meetPand, RAND, RANDSTAP } from './vlakken';

const huis: Pandgegevens = {
  bag: '0503100000000001', bouwjaar: 1932, glasdak: false, hoogte: 9, goot: 6, grondvlak: 60, schuin: 1, x: 0, z: 0,
};

/** Huis van 6 bij 10 meter: goot op 5 meter, nok op 8 meter langs de x-as. */
function maakHuis(): Tegelvorm {
  const hoeken = [
    [0, 0, 0], [10, 0, 0], [10, 0, 6], [0, 0, 6], [0, 5, 0], [10, 5, 0], [10, 5, 6], [0, 5, 6], [0, 8, 3], [10, 8, 3],
  ];
  const vlakken = [
    [3, 2, 6], [3, 6, 7], [1, 0, 4], [1, 4, 5], [2, 1, 5], [2, 5, 6], [6, 5, 9], [0, 3, 7], [0, 7, 4], [4, 7, 8],
    [7, 6, 9], [7, 9, 8], [5, 4, 8], [5, 8, 9], [0, 1, 2], [0, 2, 3],
  ];
  const plek = Float32Array.from(vlakken.flat().flatMap((h) => hoeken[h]!));
  return {
    plek, index: Uint32Array.from({ length: vlakken.length * 3 }, (_, i) => i), gebouw: new Uint16Array(vlakken.length * 3),
    panden: [{ bag: huis.bag, bouwjaar: 1932, glasdak: false }],
  };
}

describe('vorm van een gebouw', () => {
  const { plek, index } = maakHuis();
  const vorm = meetPand(plek, index, Array.from({ length: 16 }, (_, i) => i * 3));

  test('meet goot, nok en grondvlak', () => {
    expect(vorm.goot).toBeCloseTo(5);
    expect(vorm.top - vorm.grond).toBeCloseTo(8);
    expect(vorm.grondvlak).toBeCloseTo(60);
    expect(vorm.schuin).toBeCloseTo(1);
  });

  test('een muur heeft een dakrand onder het dak, en niet waar hij zelf op een lager dak begint', () => {
    // Een plat dak op 3 meter, met een muur eronder en aan de overkant een muur die er bovenop staat.
    const hoeken = [[0, 0, 5], [5, 0, 5], [5, 3, 5], [0, 3, 5], [0, 3, 0], [5, 3, 0], [5, 6, 0], [0, 6, 0]];
    const driehoeken = [[0, 1, 2], [0, 2, 3], [3, 2, 5], [3, 5, 4], [4, 5, 6], [4, 6, 7]];
    const plat = Float32Array.from(driehoeken.flat().flatMap((h) => hoeken[h]!));
    const { rand } = meetPand(plat, Uint32Array.from({ length: 18 }, (_, i) => i), driehoeken.map((_, i) => i * 3));
    const goten = driehoeken.map((_, i) => [...rand.subarray(i * 9, i * 9 + 3)].some((r) => Math.floor(r / RANDSTAP) === RAND.goot));
    expect([goten[0]! || goten[1]!, goten[4]! || goten[5]!]).toEqual([true, false]);
  });

  test('voegt muurdelen samen tot vier gevels over de volle breedte', () => {
    expect(vorm.muren.map(({ van, tot }) => Math.round(tot - van)).sort((a, b) => a - b)).toEqual([6, 6, 10, 10]);
  });

  test('vindt goot, windveer en nok, en laat de bodem weg', () => {
    const soorten = new Set([...vorm.rand].map((waarde) => Math.floor(waarde / RANDSTAP)));
    expect(soorten).toEqual(new Set([RAND.geen, RAND.goot, RAND.windveer, RAND.nok]));
    expect(vorm.soort[14]).toBe(0);
  });
});

test('een tegel krijgt dakpannen op het dak en stenen op de muur', () => {
  const kenmerk = { muur: '#9a5340', muurmateriaal: 'baksteen', dakmateriaal: 'dakpan', herkomst: 'bron' } as const;
  const uit = verwerkTegel(maakHuis(), { kenmerken: { [huis.bag]: kenmerk }, kaart: [], foto: null });
  const materialen = new Set(Array.from({ length: uit.gebouw.length }, (_, i) => uit.verf[i * 4 + 3]));
  expect(materialen).toContain(MATERIAAL.baksteen);
  expect(materialen).toContain(MATERIAAL.dakpan);
  expect([...uit.verf.subarray(0, 3)]).toEqual([0x9a, 0x53, 0x40]);
});

test('ook op de Markt van Delft, 600 meter verderop, komt er geen raam dat door de daklijn wordt afgesneden', () => {
  const hoekenOp = (afstand: number) => (['jarenDertig', 'grachtenpand', 'statig'] as const).reduce((som, raam) => {
    const tegel = maakHuis();
    // Een groot gebouw heeft ramen tot in de punt van zijn gevel, dus daar snijdt het schuine dak erdoorheen.
    const plek = tegel.plek.map((waarde, i) => (i % 3 === 0 ? waarde * 6 + afstand : waarde));
    const kenmerken = { [huis.bag]: { raam, muurmateriaal: 'baksteen', herkomst: 'bron' } } as const;
    return som + verwerkTegel({ ...tegel, plek }, { kenmerken, kaart: [], foto: null }).gebouw.length;
  }, 0);
  // Een gevel met een afgesneden raam wordt opgedeeld; dat zie je aan het aantal hoekpunten.
  expect(hoekenOp(600)).toBe(hoekenOp(400));
  expect(hoekenOp(600)).toBeGreaterThan(hoekenOp(1000));
});

test('een spitse gevel waarvan we de ramen kennen, blijft nooit blind', () => {
  const blind = (raam?: 'jarenDertig') => {
    // Over veel huizen gemeten, want welke gevel blind is hangt van het nummer af.
    let zonder = 0;
    for (let i = 0; i < 12; i++) {
      const [tegel, bag] = [maakHuis(), `05031000000000${i + 10}`];
      tegel.panden[0] = { ...tegel.panden[0]!, bag };
      const kenmerk = { raam, muurmateriaal: 'baksteen', herkomst: 'bron' } as const;
      const uit = verwerkTegel(tegel, { kenmerken: { [bag]: kenmerk }, kaart: [], foto: null });
      for (let k = 0; k < uit.gebouw.length; k++) {
        if (uit.verf[k * 4 + 3] === MATERIAAL.baksteen && uit.detail[k * 4]! % 16 === RAAM.geen) zonder++;
      }
    }
    return zonder;
  };
  // Ook een gewone gevel heeft wat dichte stukken, onder de schuine dakrand. Die blijven.
  expect(blind()).toBeGreaterThan(blind('jarenDertig'));
});

test.each([[1700, 12, 90, 'binnenstad'], [1888, 12, 90, 'statig'], [1932, 9, 60, 'jarenDertig'], [1965, 9, 60, 'naoorlogs'],
  [1965, 30, 400, 'flat'], [1985, 9, 60, 'rijtjes'], [2012, 9, 60, 'nieuwbouw'], [2012, 60, 900, 'glas'], [1990, 6, 2000, 'loods'],
] as const)('schat bij bouwjaar %i, %i meter hoog en %i m2 een gevel als %s', (bouwjaar, hoogte, grondvlak, soort) => {
  expect(kiesGevelsoort({ ...huis, bouwjaar, hoogte, goot: hoogte - 1, grondvlak })).toBe(soort);
});

describe('rijen', () => {
  const buur = (bag: string, x: number, extra: Partial<Pandgegevens> = {}) => ({ ...huis, bag, x, ...extra });

  test('huizen uit dezelfde rij zien er hetzelfde uit, een ander bouwjaar niet', () => {
    const [a, b, c] = vindRijen([buur('3', 12), buur('1', 6), buur('2', 0, { bouwjaar: 1970 })]);
    expect(a).toBe('1');
    expect(b).toBe('1');
    expect(c).toBe('2');
  });

  test('oude huizen in de binnenstad blijven los', () => {
    expect(new Set(vindRijen([buur('1', 0, { bouwjaar: 1700 }), buur('2', 6, { bouwjaar: 1700 })])).size).toBe(2);
  });
});

describe('kleur van het dak', () => {
  test('schaduw en losse vlekken tellen niet mee', () => {
    const donker = Array.from({ length: 12 }, (): Kleur => [30, 34, 48]);
    const rood = Array.from({ length: 20 }, (): Kleur => [170, 96, 72]);
    expect(middelsteKleur([...donker, ...rood, [255, 255, 255]])).toEqual([170, 96, 72]);
    expect(middelsteKleur(rood.slice(0, 3))).toBeNull();
  });

  test('kiest een materiaal bij de gemeten kleur', () => {
    expect(schuinMateriaalBij([170, 96, 72], huis, 'vlakkepan')).toBe('dakpan');
    expect(schuinMateriaalBij([90, 90, 94], huis, 'dakpan')).toBe('vlakkepan');
    expect(platMateriaalBij([104, 122, 84], huis, 'bitumen')).toBe('sedum');
    expect(platMateriaalBij([210, 210, 208], huis, 'bitumen')).toBe('lichtdak');
  });

  test('een gemengde kleur blijft binnen het geloofwaardige', () => {
    expect(Math.max(...mengDakkleur([255, 255, 255], 'lichtdak'))).toBeLessThanOrEqual(214);
  });
});

test('een geschatte kleur heet nooit echt', () => {
  expect(kiesPandstijl(huis, huis.bag).herkomst).toEqual({ muur: 'geschat', dak: 'geschat' });
  const kaart = { x: 1, z: 0, grondvlak: 62, gevel: '#FFFFFF', gevelmateriaal: null, dak: null, dakmateriaal: null };
  expect(zoekKaartkleur([{ ...kaart, x: 30 }, { ...kaart, grondvlak: 400 }], huis)).toBeNull();
  const stijl = metKaart(kiesPandstijl(huis, huis.bag), zoekKaartkleur([kaart], huis));
  expect(stijl.herkomst).toEqual({ muur: 'kaart', dak: 'geschat' });
});
