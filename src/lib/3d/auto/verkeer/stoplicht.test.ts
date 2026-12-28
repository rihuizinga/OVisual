import { expect, it } from 'vitest';
import bestand from '@/services/omgeving/straatbeeld/DT.json';
import wegennet from '@/services/omgeving/wegennet/DT.json';
import type { Wegennet } from '../../../wegen/wegennet';
import { maakGemengdToeval } from '../../../rekenen/toeval';
import { lichtplekken, type Straatbeeld } from '../../omgeving/straatbeeld';
import type { Autogrond } from '../rijden/ondergrond';
import { maakRijnet } from './rijnet';
import { maakStopstrepen, totRood } from './stoplicht';
import { maakVerkeer } from './verkeer';

const net = maakRijnet(wegennet as Wegennet);
const midden = { lat: 52.0066680908203, lng: 4.35638904571533 };
const lichten = lichtplekken((bestand as unknown as Straatbeeld).lichten!, midden);
const vrij = { hoogte: () => 0, botst: () => false } as unknown as Autogrond;
const SEC = 0.1;

it('wie niet meer kan stoppen rijdt door, en wie voorbij de streep is ook', () => {
  const strepen = [{ langs: 20, dicht: () => true }];
  expect(totRood(strepen, 10, 7)).toBe(10);
  expect(totRood(strepen, 18, 7)).toBeNull();
  expect(totRood(strepen, 21, 0)).toBeNull();
  expect(totRood([{ langs: 20, dicht: () => false }], 10, 7)).toBeNull();
});

it('in Delft rijdt niemand door rood, en na het groene licht rijdt iedereen weer', { timeout: 30_000 }, () => {
  let nu = 0;
  const strepen = maakStopstrepen(net, lichten, () => nu);
  const metLicht = net.stroken.filter(({ id }) => strepen(id).length > 0);
  expect(metLicht.length).toBeGreaterThan(5);
  let [gewacht, doorgereden, langst] = [0, 0, 0];
  for (const [i, { punten }] of metLicht.slice(0, 5).entries()) {
    const verkeer = maakVerkeer({
      net, grond: vrij, anders: () => 0, isOversteek: () => false, mensen: () => [], voertuigen: () => [], toeter: () => {},
      toeval: maakGemengdToeval(i + 1), strepen,
    });
    const was = new Map<string, { strook: string; op: number }>();
    for (let t = 0; t < 120; t += SEC, nu += SEC) {
      verkeer.ververs(SEC, { x: punten[0]![0], y: 0, z: punten[0]![1], naar: [0, -1] }, 14);
      for (const wagen of verkeer.wagens()) {
        const { stuk, van } = wagen.pad.stukOp(wagen.langs());
        const [op, eerder] = [wagen.langs() - van, was.get(wagen.id)];
        was.set(wagen.id, { strook: stuk.id, op });
        langst = Math.max(langst, wagen.stil());
        for (const { langs, dicht } of stuk.bocht ? [] : strepen(stuk.id)) {
          if (!dicht()) continue;
          if (wagen.stil() > 1 && langs - op < 2 && langs >= op) gewacht++;
          // Net voorbij de streep en niet van plan te stoppen: alleen erg als hij eerst stilstond.
          if (eerder?.strook === stuk.id && eerder.op <= langs && op > langs && wagen.snelheid() < 2) doorgereden++;
        }
      }
    }
  }
  expect(gewacht).toBeGreaterThan(50);
  expect(doorgereden).toBe(0);
  expect(langst).toBeLessThan(60);
});
