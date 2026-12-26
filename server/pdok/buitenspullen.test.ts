// @vitest-environment node
import { expect, test } from 'vitest';
import { leesSpullen, type Puntobject } from './buitenspullen.ts';

const ding = (plus_type: string | null, hoogte = 0, type = 'Point'): Puntobject => ({
  geometry: { type, coordinates: [4.35606542, 52.00860701] },
  properties: { plus_type, relatieve_hoogteligging: hoogte },
});

test('geeft plekken per soort, met de breedtegraad eerst', () => {
  const uit = leesSpullen('paal', [ding('lichtmast'), ding('poller'), ding('afsluitpaal')]);
  expect(uit).toEqual({ lantaarn: [[52.008607, 4.356065]], paaltje: [[52.008607, 4.356065], [52.008607, 4.356065]] });
});

test('laat weg wat we niet tekenen, wat niet op straatniveau staat en wat geen punt is', () => {
  const objecten = [ding('sirene'), ding(null), ding('lichtmast', -1), ding('lichtmast', 1), ding('lichtmast', 0, 'Polygon')];
  expect(leesSpullen('paal', objecten)).toEqual({});
});

test('vult een bestaand antwoord aan', () => {
  const bomen = leesSpullen('vegetatieobject_punt', [ding('boom')]);
  expect(Object.keys(leesSpullen('put', [ding('kolk'), ding('inspectie- / rioolput')], bomen))).toEqual(['boom', 'kolk', 'putdeksel']);
});
