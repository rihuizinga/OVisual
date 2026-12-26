import { afterEach, expect, test } from 'vitest';
import type { Halte } from '@/services/ov/types';
import { bewaarRecent, leesRecent } from './recent';

const halte = (id: string): Halte => ({ id, naam: id, toelichting: null, soorten: ['trein'] });

afterEach(() => localStorage.clear());

test('bewaart de laatste drie reizen, de nieuwste eerst en zonder dubbele', () => {
  for (const naar of ['a', 'b', 'c', 'd', 'b']) bewaarRecent({ van: halte('ut'), naar: halte(naar) });
  expect(leesRecent().map(({ naar }) => naar.id)).toEqual(['b', 'd', 'c']);
});

test('gaat door als de opslag onleesbaar is', () => {
  localStorage.setItem('ovisual.recent', '{kapot');
  expect(leesRecent()).toEqual([]);
});
