import { expect, it } from 'vitest';
import type { Plaats } from '../../wereld/typen';
import { beginRoute, volgRoute, type RustigeNavigatie } from '../index';
import { zetTrein } from './dubbeldekker';
import { langs } from './hulp';

function loop(navigatie: RustigeNavigatie, van: Plaats, naar: Plaats): Plaats {
  const loper = beginRoute(van, navigatie.route(van, naar)!, 1.4);
  let stand = 'onderweg';
  for (let i = 0; i < 60 * 240 && stand === 'onderweg'; i++) stand = volgRoute(navigatie, loper, 1 / 60);
  expect(stand).toBe('klaar');
  return loper.plek;
}

it('in Delft stap je door een open deur in, ga je naar boven, en stap je weer uit', () => {
  let open = false;
  const { navigatie, plek, trein } = zetTrein(() => open);
  const vertrek = navigatie.voegToe(trein);
  const boven = [...trein.zitplekken].sort((a, b) => b.gang.y - a.gang.y)[0]!.gang;
  expect(navigatie.route(plek, boven)).toBeNull();
  open = true;
  const route = navigatie.route(plek, boven)!;
  expect(route).not.toBeNull();
  const soorten = new Set(langs(route).map((punt) => navigatie.vloerBij(punt)?.soort));
  expect(soorten.has('deur') && soorten.has('trap')).toBe(true);
  const aangekomen = loop(navigatie, plek, boven);
  expect(aangekomen.y).toBeCloseTo(boven.y, 1);
  expect(navigatie.vloerBij(loop(navigatie, aangekomen, plek))?.soort).toBe('perron');
  vertrek();
  expect(navigatie.route(plek, boven)).toBeNull();
});

it('elke zitplek in de trein is vanaf het perron te bereiken', () => {
  const { navigatie, plek, trein } = zetTrein(() => true);
  navigatie.voegToe(trein);
  const mis = trein.zitplekken.filter(({ gang }) => navigatie.route(plek, gang) === null).map(({ id }) => id);
  expect(mis).toEqual([]);
});
