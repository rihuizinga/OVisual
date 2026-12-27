import { describe, expect, test } from 'vitest';
import type { Punt } from '../../spoor/spoorpad';
import { maakRandvorm, zoekRanden } from './randen';
import { bereidStraatVoor, buffersVan } from './rekenStraat';
import { snijBij, snijUit } from './snijUit';
import { tintBij, verfVan } from './tint';
import { oppervlak } from '@/lib/wegen/grenzen';
import type { Gronddeel, Grondvorm, Peil } from './typen';
import { legrichting } from './vormen';

const vak = (x: number, z: number, breed: number, diep: number): Punt[] =>
  [[x, z], [x + breed, z], [x + breed, z + diep], [x, z + diep]];
const deel = (peil: Peil, ...ringen: Punt[][]): Gronddeel => ({ soort: peil === 'water' ? 'water' : 'asfalt', peil, ringen });
const vlakte = (vlakken: [Punt, Punt, Punt][]) => vlakken.reduce((som, vlak) => som + Math.abs(oppervlak(vlak)), 0);

function vlakteVan({ plekken, index }: Grondvorm) {
  const punt = (i: number): Punt => [plekken[index[i]! * 3]!, plekken[index[i]! * 3 + 2]!];
  const nummers = Array.from({ length: index.length / 3 }, (_, i) => i * 3);
  const driehoeken = nummers.map((i): [Punt, Punt, Punt] => [punt(i), punt(i + 1), punt(i + 2)]);
  return { totaal: vlakte(driehoeken), omhoog: driehoeken.every((vlak) => oppervlak(vlak) <= 0) };
}

describe('snijden', () => {
  const heel: [Punt, Punt, Punt][] = [[[0, 0], [10, 0], [10, 10]], [[0, 0], [10, 10], [0, 10]]];

  test('een trapgat gaat eruit, welke kant de rand ook op loopt', () => {
    expect(vlakte(snijUit(heel, [vak(4, 4, 2, 3)]))).toBeCloseTo(94, 6);
    expect(vlakte(snijUit(heel, [vak(4, 4, 2, 3).reverse()]))).toBeCloseTo(94, 6);
  });

  test('wat buiten de luchtfoto valt, gaat eraf', () => {
    expect(vlakte(snijBij(heel, 6))).toBeCloseTo(36, 6);
  });
});

describe('stoepranden', () => {
  const straat = [deel('hoog', vak(0, 0, 5, 10)), deel('laag', vak(5, 0, 5, 10))];

  test('tussen stoep en rijbaan komt één band, met de rijbaan aan de open kant', () => {
    const randen = zoekRanden(straat, 100);
    expect(randen).toHaveLength(1);
    const { plekken, normalen } = maakRandvorm(randen);
    expect(plekken).toHaveLength(36);
    // De staande kant kijkt naar de rijbaan, die naar het oosten ligt.
    expect(normalen[18]).toBeCloseTo(1, 6);
  });

  test('gelijke hoogte, een gebouw aan de stoep en een brug geven geen band', () => {
    expect(zoekRanden([deel('hoog', vak(0, 0, 5, 10)), deel('voet', vak(5, 0, 5, 10))], 100)).toHaveLength(0);
    expect(zoekRanden([straat[0]!, { ...straat[1]!, brug: true }], 100)).toHaveLength(0);
  });

  test('langs water komt een kademuur, ook rond een eiland', () => {
    const eiland = vak(4, 4, 2, 2);
    const randen = zoekRanden([deel('water', vak(0, 0, 10, 10), eiland), deel('hoog', eiland)], 100);
    expect(randen.map(({ laag }) => laag)).toEqual(['water', 'water', 'water', 'water']);
  });
});

describe('straat uitrekenen', () => {
  test('alle vlakken liggen met de bovenkant omhoog en niets raakt kwijt', () => {
    const delen = [deel('laag', vak(0, 0, 10, 10), vak(2, 2, 3, 3)), deel('laag', [])];
    const uit = bereidStraatVoor({ delen, openingen: [], straal: 50 }, null).rond([0, 0]);
    const { totaal, omhoog } = vlakteVan(uit.vloeren[0]![1]);
    expect(totaal).toBeCloseTo(91, 4);
    expect(omhoog).toBe(true);
    expect(uit.vloeren[0]![1].plekken[1]).toBeCloseTo(-0.08, 6);
    expect(new Set(buffersVan(uit)).size).toBe(buffersVan(uit).length);
  });

  test('in een trapgat of op de vloer van het station komt geen straat en geen stoeprand', () => {
    const delen = [deel('hoog', vak(0, 0, 5, 10)), deel('laag', vak(5, 0, 5, 10))];
    // Een L-vorm: de eigen vloer van een station is zelden bol.
    const vloer: Punt[] = [[0, 0], [10, 0], [10, 2], [2, 2], [2, 10], [0, 10]];
    const uit = bereidStraatVoor({ delen, openingen: [vloer], straal: 50 }, null).rond([0, 0]);
    expect(uit.vloeren.reduce((som, [, vorm]) => som + vlakteVan(vorm).totaal, 0)).toBeCloseTo(64, 4);
    const boven = bereidStraatVoor({ delen, openingen: [vak(4, 0, 2, 10)], straal: 50 }, null).rond([0, 0]);
    expect(boven.stoeprand.plekken).toHaveLength(0);
  });

  test('een brug loopt over de kademuur door tot op de straat, zonder randje dwars over de weg', () => {
    const [weg, kade] = [deel('laag', vak(-20, 10.5, 40, 8)), { ...deel('hoog', vak(-20, 10, 40, 0.5)), soort: 'stoeprand' as const }];
    const brug = { ...deel('laag', vak(-3, 0, 6, 10)), brug: true as const };
    // Aan de overkant van de weg ligt een gewone stoep; die houdt zijn hele rand.
    const delen = [weg, kade, brug, deel('water', vak(-20, 0, 40, 10)), deel('hoog', vak(-20, 18.5, 40, 3))];
    const uit = bereidStraatVoor({ delen, openingen: [], straal: 50 }, null).rond([0, 5]);
    const muur = uit.vloeren.find(([soort]) => soort === 'stoeprand')![1];
    expect(vlakteVan(muur).totaal).toBeCloseTo(34 * 0.5, 1);
    const { plekken } = uit.stoeprand;
    const banden = Array.from({ length: plekken.length / 3 }, (_, i) => [plekken[i * 3]!, plekken[i * 3 + 2]!] as const);
    expect(banden.some(([x]) => Math.abs(x) > 3.2)).toBe(true);
    expect(banden.filter(([x, z]) => Math.abs(x) < 2.9 && z < 12)).toEqual([]);
    const overkant = banden.filter(([, z]) => z > 18).map(([x]) => x);
    expect([Math.min(...overkant), Math.max(...overkant)]).toEqual([-20, 20]);
    const los = delen.map((stuk) => (stuk === brug ? { ...brug, eigenDek: true as const } : stuk));
    const zonderDek = bereidStraatVoor({ delen: los, openingen: [], straal: 50 }, null);
    const asfalt = ({ vloeren }: typeof uit) => vlakteVan(vloeren.find(([soort]) => soort === 'asfalt')![1]).totaal;
    expect(asfalt(uit) - asfalt(zonderDek.rond([0, 5]))).toBeCloseTo(60, 1);
    // Langs de zijkant van het wegdek eindigt de muur met een nette band.
    expect(banden.some(([x, z]) => Math.abs(Math.abs(x) - 3) < 0.02 && z < 10.1)).toBe(true);
  });

  test('komt een brug half op de stoep uit, dan ligt alleen daar een band', () => {
    const brug = { ...deel('laag', vak(-3, 0, 6, 10)), brug: true as const };
    const kade = { ...deel('hoog', vak(-20, 10, 40, 0.5)), soort: 'stoeprand' as const };
    const delen = [brug, kade, deel('laag', vak(-20, 10.5, 20, 8)), deel('hoog', vak(0, 10.5, 20, 8)), deel('water', vak(-20, 0, 40, 10))];
    const { plekken } = bereidStraatVoor({ delen, openingen: [], straal: 50 }, null).rond([0, 5]).stoeprand;
    const dwars = Array.from({ length: plekken.length / 3 }, (_, i) => [plekken[i * 3]!, plekken[i * 3 + 2]!] as const)
      .filter(([x, z]) => Math.abs(x) < 2.9 && z > 10.1 && z < 10.8).map(([x]) => x);
    expect(Math.max(...dwars)).toBeGreaterThan(2.3);
    expect(Math.min(...dwars)).toBeGreaterThan(-0.6);
  });

  test('wat ver weg ligt, wordt niet gebouwd, en stoepranden alleen dichtbij', () => {
    const delen = [deel('hoog', vak(100, 0, 5, 10)), deel('laag', vak(105, 0, 5, 10))];
    const { rond } = bereidStraatVoor({ delen, openingen: [], straal: 420 }, null);
    expect(rond([0, 0]).vloeren).toHaveLength(1);
    expect(rond([0, 0]).stoeprand.plekken).toHaveLength(0);
    expect(rond([90, 0]).stoeprand.plekken.length).toBeGreaterThan(0);
    expect(rond([-200, 0]).vloeren).toHaveLength(0);
  });

  test('stenen liggen langs de lange kant, op een kwartslag na', () => {
    const [c, s] = legrichting([[0, 0], [10, 10], [8, 12], [-2, 2]]);
    expect(Math.abs(c)).toBeCloseTo(Math.SQRT1_2, 6);
    expect(Math.abs(s)).toBeCloseTo(Math.SQRT1_2, 6);
  });
});

describe('tint uit de luchtfoto', () => {
  test('een grijzere foto maakt klinkers minder rood, zonder ze lichter te maken', () => {
    const [r, , b] = tintBij('klinkerKeper', [0.3, 0.27, 0.25], { licht: 0.27, kleur: [1.1, 1, 0.9] })!;
    expect(r).toBeLessThan(1);
    expect(b).toBeGreaterThan(1);
  });

  test('in de schaduw van een gebouw krijgt de steen de kleur van zijn buren in de zon', () => {
    const tint = tintBij('klinkerKeper', [0.02, 0.025, 0.05], { licht: 0.26, kleur: [1.1, 1, 0.9] })!;
    const inDeZon = tintBij('klinkerKeper', [0.286, 0.26, 0.234], { licht: 0.26, kleur: [1.1, 1, 0.9] })!;
    tint.forEach((waarde, i) => expect(waarde).toBeCloseTo(inDeZon[i]!, 1));
    expect(verfVan(null)).toEqual([128, 128, 128]);
  });

  test('een boomkroon boven de straat kleurt de stenen niet groen, gras wel', () => {
    const buurt = { licht: 0.25, kleur: [1.1, 1, 0.9] as const };
    const [r, g] = tintBij('stoeptegel', [0.18, 0.28, 0.12], buurt)!;
    expect(g).toBeLessThan(r * 1.02);
    const [grasrood, grasgroen] = tintBij('gras', [0.18, 0.28, 0.12], buurt)!;
    expect(grasgroen / grasrood).toBeGreaterThan(g / r);
  });

  test('water krijgt nooit een tint', () => {
    expect(tintBij('water', [0.1, 0.1, 0.1], { licht: 0.1, kleur: [1, 1, 1] })).toBeNull();
  });

  test('een witte marktkraam op de foto maakt de straat niet wit', () => {
    const buurt = { licht: 0.25, kleur: [1.1, 1, 0.9] as const };
    const [kraam, straat] = [[0.8, 0.8, 0.8], [0.275, 0.25, 0.225]] as const;
    const gewoon = tintBij('klinkerKeper', straat, buurt)!;
    tintBij('klinkerKeper', kraam, buurt)!.forEach((waarde, i) => expect(waarde).toBeCloseTo(gewoon[i]!, 1));
  });
});
