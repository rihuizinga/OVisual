import { expect, it } from 'vitest';
import { dichtstOpLijn, maakPadzoeker, middenVanTrein, padLengte, type Punt } from '../../spoor/spoorpad';
import { maakLoopdeel, wereldstelsel } from '../../trein/loopvlakken';
import { proefdeel } from '../../trein/plan/proeftrein';
import { Spoorbocht } from '../../trein/vorm/spoorbocht';
import type { Plaats } from '../../wereld/typen';
import { beginRoute, volgRoute, type RustigeNavigatie } from '../index';
import { laadStation, langs } from './hulp';

const { plan } = proefdeel('virm_4');
const indeling = { vloeren: plan.vloeren, deuren: plan.deuren, stoelen: plan.stoelen, bakken: plan.prullenbakken };

/** Zet een echte dubbeldekker langs het perron van Delft, op het spoor dat het dichtst bij `plek` ligt. */
function zetTrein(open: () => boolean) {
  const delft = laadStation('delft');
  const { plek } = delft.perrons[0]!;
  const afstand = (spoor: readonly Punt[]) => dichtstOpLijn(spoor, [plek.x, plek.z]).afstand;
  const punten = delft.station.treinsporen.filter((spoor) => padLengte(spoor) > plan.lengte).sort((a, b) => afstand(a) - afstand(b))[0]!;
  const pad = { punten, lengte: padLengte(punten), stop: 0 };
  pad.stop = Array.from({ length: Math.floor(pad.lengte) }, (_, i) => i)
    .map((i) => ({ i, ver: Math.hypot(maakPadzoeker(punten)(i).x - plek.x, maakPadzoeker(punten)(i).z - plek.z) }))
    .sort((a, b) => a.ver - b.ver)[0]!.i;
  const midden = middenVanTrein(pad, plan.lengte);
  const bocht = new Spoorbocht(plan.lengte);
  bocht.leg((meter) => maakPadzoeker(punten)(midden - plan.lengte / 2 + meter), delft.station.railhoogte);
  const kant = bocht.naarTrein(plek).opzij > 0 ? 1 : -1;
  const trein = maakLoopdeel(wereldstelsel(bocht), indeling, { kant, naam: 'trein', open });
  return { ...delft, plek, trein };
}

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
